import ArrayQueue from "./queue.js";
import { spawn, ChildProcess } from "child_process";
import fs from "fs";
import path from "path";
import { parse, init } from "es-module-lexer";
import { getAbsolute, getVariableInfo, VariableInfo } from "./utils.js";

interface DiscoveredImport {
  variablesInfo: VariableInfo;
  absolutePath: string;
}

interface FileInfo {
  variables: VariableInfo;
  areAllVariablesNeeded: boolean;
  filePath: string;
}

interface GetCtxResult {
  nextQueue: DiscoveredImport[];
  curLen: number;
}

const getClipboardCommand = (): { command: string; args: string[] } => {
  const command =
    process.platform === "darwin"
      ? "pbcopy"
      : process.platform === "win32"
        ? "clip"
        : "xclip";
  const args = command === "xclip" ? ["-selection", "clipboard"] : [];
  return { command, args };
};

const getCtx = async (
  fileInfo: FileInfo,

  _remainingLen: number,
  proc: ChildProcess,
  alias: Map<string, string>,
): Promise<GetCtxResult> => {
  await init;
  const { variables, areAllVariablesNeeded, filePath } = fileInfo;
  return new Promise((resolve, reject) => {
    const discoveredDirs: DiscoveredImport[] = [];
    let fileContent = "";
    const stream = fs.createReadStream(filePath, { encoding: "utf8" });

    stream.on("data", (chunk) => {
      fileContent += chunk;
    });

    stream.on("end", async () => {
      const header = `\n--- File: ${filePath} ---\n`;
      let modules = "";

      try {
        const [imports] = parse(fileContent);
        const lastImportPos = imports[imports.length - 1].se;
        const logicPart = await traverseLogicTree(
          fileContent.slice(lastImportPos),
          areAllVariablesNeeded,
        );

        for (const imp of imports) {
          const importPath = imp.n;
          if (!importPath) continue;
          const statement = fileContent.slice(imp.ss, imp.se);
          if (
            !(
              importPath.startsWith(".") ||
              importPath.startsWith("/") ||
              importPath.startsWith("@")
            )
          ) {
            modules += statement;
            continue;
          }

          const variablesInfo = getVariableInfo(statement);
          const absolutePath = getAbsolute(importPath, alias, filePath);
          discoveredDirs.push({ variablesInfo, absolutePath });
        }

        if (areAllVariablesNeeded) proc.stdin?.write(fileContent);

        resolve({
          nextQueue: discoveredDirs,
          curLen: fileContent.length,
        });
      } catch (err) {
        reject(err);
      }
    });

    stream.on("error", reject);
  });
};

export const branchExplorer = async (
  homeDir: string,
  maxLen: number,
  alias: Map<string, string> = new Map(),
): Promise<void> => {
  let ctxLen = 0;
  const queue = new ArrayQueue<DiscoveredImport>();

  const { command, args } = getClipboardCommand();
  const proc = spawn(command, args);

  const { nextQueue, curLen } = await getCtx(homeDir, maxLen, proc, alias);
  queue.enqueue(nextQueue);
  ctxLen += curLen;

  while (!queue.isEmpty() && ctxLen < maxLen) {
    const item = queue.dequeue();
    if (!item) break;

    try {
      const { nextQueue, curLen } = await getCtx(
        item.absolutePath,
        maxLen - ctxLen,
        proc,
        alias,
      );
      ctxLen += curLen;
      queue.enqueue(nextQueue);
    } catch (err) {
      // Skip files that can't be read
      console.error(`Could not read: ${item.absolutePath}`);
    }
  }

  proc.stdin?.end();
};
