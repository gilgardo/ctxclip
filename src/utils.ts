import path from "path";

export interface VariableInfo {
  isThereDefault: boolean;
  variablesName: string[];
}

export const getVariableInfo = (statement: string): VariableInfo => {
  const defaultMatch = statement.match(
    /import\s+([a-zA-Z_$][\w$]*)(?:\s*,|\s+from)/
  );
  const isThereDefault = defaultMatch !== null;

  const namedMatch = statement.match(/\{([\s\S]+?)\}/);
  const namedImports = namedMatch
    ? namedMatch[1].split(",").map((s) => s.trim())
    : [];

  return { isThereDefault, variablesName: namedImports };
};

export const getAbsolute = (
  rawDir: string,
  alias: Map<string, string>,
  currentPath: string
): string => {
  if (rawDir.startsWith("/")) return rawDir;

  let cleanedFromAlias = rawDir;
  if (rawDir.startsWith("@")) {
    const aliasKey = rawDir.match(/@[^/]+\//)?.[0];
    if (aliasKey) {
      const aliasValue = alias.get(aliasKey);
      if (aliasValue) {
        cleanedFromAlias = rawDir.replace(aliasKey, aliasValue);
      }
    }
  }

  return path.resolve(path.dirname(currentPath), cleanedFromAlias);
};
