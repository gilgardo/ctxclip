import ArrayQueue from "./queue";
import { spawn } from "child_process";
const branchExplorer = (homeDir, maxLen) => {
  let ctxLen = 0;
  const queue = new ArrayQueue();
  const command =
    process.platform === "darwin"
      ? "pbcopy"
      : process.platform === "win32"
        ? "clip"
        : "xclip";
  const args = command === "xclip" ? ["-selection", "clipboard"] : [];

  const proc = spawn(command, args);
  const { nextQueue, curLen } = getCtx(homeDir, maxLen, proc);
  queue.enqueue(nextQueue);

  ctxLen += curLen;

  while (!queue.isEmpty() && ctxLen < maxLen) {
    const { nextQueue, curLen } = getCtx(
      queue.dequeue(),
      maxLen - ctxLen,
      proc,
    );
    ctxLen += curLen;
    queue.enqueue(nextQueue);
  }
  proc.stdin.end();
};

const getCtx = async (filePath, tokensAvaible, proc) => {
  await init; // Ensure lexer is ready

  return new Promise((resolve, reject) => {
    const discoveredDirs = [];
    let currentFileContent = "";

    const stream = fs.createReadStream(filePath, { encoding: "utf8" });

    stream.on("data", (chunk) => {
      currentFileContent += chunk;
    });

    stream.on("end", async () => {
      try {
        proc.stdin.write(`\n--- File: ${filePath} ---\n`);
        proc.stdin.write(currentFileContent);

        const [imports] = parse(currentFileContent);

        for (const imp of imports) {
          if (imp.n && (imp.n.startsWith(".") || imp.n.startsWith("@"))) {
            // Logic to resolve the path to a real directory
            const absolutePath = resolveToRealDir(filePath, imp.n);
            discoveredDirs.push(absolutePath);
          }
        }

        resolve({
          nextQueue: discoveredDirs,
          curLen: currentFileContent.length,
        });
      } catch (err) {
        reject(err);
      }
    });

    stream.on("error", reject);
  });
};
