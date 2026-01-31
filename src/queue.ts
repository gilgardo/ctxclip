class Node<T> {
  value: T;
  next: Node<T> | null = null;

  constructor(value: T) {
    this.value = value;
  }
}

export default class ArrayQueue<T> {
  private head: Node<T> | null = null;
  private tail: Node<T> | null = null;
  private _length = 0;

  get length(): number {
    return this._length;
  }

  enqueue(elements: T[]): void {
    for (const item of elements) {
      const newNode = new Node(item);

      if (!this.head) {
        this.head = newNode;
        this.tail = newNode;
      } else {
        this.tail!.next = newNode;
        this.tail = newNode;
      }
      this._length++;
    }
  }

  dequeue(): T | null {
    if (this.isEmpty()) return null;

    const value = this.head!.value;
    this.head = this.head!.next;
    this._length--;

    if (this._length === 0) {
      this.tail = null;
    }

    return value;
  }

  isEmpty(): boolean {
    return this._length === 0;
  }
}
