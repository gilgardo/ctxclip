import parser from "@babel/parser";
import traverse, { type NodePath } from "@babel/traverse";
import generate from "@babel/generator";
import * as t from "@babel/types";
import type { VariableDeclarator, VariableDeclaration, Identifier } from "@babel/types";

export const ABSCleaner = (
  code: string,
  allowedVariables: string[],
): string => {
  const ast = parser.parse(code, {
    sourceType: "module",
  });

  // Track all variable declarations to know what to filter
  const declaredVariables = new Set<string>();

  // First pass: collect all declared variables
  traverse(ast, {
    VariableDeclarator(path: NodePath<VariableDeclarator>) {
      if (path.node.id.type === "Identifier") {
        declaredVariables.add(path.node.id.name);
      }
    },
  });

  // Variables to remove = declared but not in allowlist
  const variablesToRemove = [...declaredVariables].filter(
    (v) => !allowedVariables.includes(v),
  );

  // Second pass: remove declarations and references
  traverse(ast, {
    // Remove variable declarations
    VariableDeclaration(path: NodePath<VariableDeclaration>) {
      path.node.declarations = path.node.declarations.filter((declarator: VariableDeclarator) => {
        if (declarator.id.type === "Identifier") {
          return !variablesToRemove.includes(declarator.id.name);
        }
        return true;
      });

      if (path.node.declarations.length === 0) {
        path.remove();
      }
    },

    // Remove or modify expressions using removed variables
    Identifier(path: NodePath<Identifier>) {
      if (
        path.isReferencedIdentifier() &&
        variablesToRemove.includes(path.node.name)
      ) {
        // Handle different contexts
        const parent = path.parent;

        // Remove entire expression statement
        if (t.isExpressionStatement(parent)) {
          path.parentPath.remove();
        }
        // Remove from binary expressions
        else if (t.isBinaryExpression(parent)) {
          path.parentPath.remove();
        }
        // Remove from call arguments
        else if (t.isCallExpression(parent)) {
          parent.arguments = parent.arguments.filter(
            (arg) => arg !== path.node,
          );
        }
      }
    },
  });

  return generate(ast, {}, code).code;
};
