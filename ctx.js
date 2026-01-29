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

const getCtx = (dir, len) => {};
