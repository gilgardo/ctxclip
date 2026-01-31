import { Transform, TransformCallback } from "stream";

interface LineSplitterTransform extends Transform {
  _lastPart?: string;
}

export const lineSplitter: LineSplitterTransform = new Transform({
  transform(
    this: LineSplitterTransform,
    chunk: Buffer,
    _encoding: BufferEncoding,
    callback: TransformCallback
  ) {
    const data = (this._lastPart || "") + chunk.toString();
    const lines = data.split(/\r?\n/);

    this._lastPart = lines.pop();

    for (const line of lines) {
      this.push(line + "\n");
    }
    callback();
  },
  flush(this: LineSplitterTransform, callback: TransformCallback) {
    if (this._lastPart) this.push(this._lastPart);
    callback();
  },
});
