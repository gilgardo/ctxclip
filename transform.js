import { Transform } from "stream";

class AnalysisStream extends Transform {
  constructor(info, parse) {
    super();
    this.info = info;
    this.report = { nextDirs: [], token: 0 };
    this.isHeaderDone = false;
    this.parse = parse;
  }

  _transform(chunk, encoding, callback) {
    this.summary.lines += chunk.toString().split("\n").length;
    this.push(chunk);
    callback();
  }

  _flush(callback) {
    // Emit the result instead of setting an external variable
    this.emit("analysis-complete", this.summary);
    callback();
  }
}

export const lineSplitter = new Transform({
  transform(chunk, encoding, callback) {
    // Convert buffer to string and append to any leftover data from the last chunk
    let data = (this._lastPart || "") + chunk.toString();
    let lines = data.split(/\r?\n/);

    // The last element might be a partial line, save it for the next chunk
    this._lastPart = lines.pop();

    for (const line of lines) {
      this.push(line + "\n"); // Send each full line down the pipe
    }
    callback();
  },
  flush(callback) {
    // If there's anything left in the buffer at the very end, push it
    if (this._lastPart) this.push(this._lastPart);
    callback();
  },
});
