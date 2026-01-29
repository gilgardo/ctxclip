class Node {
  constructor(value) {
    this.value = value;
    this.next = null;
  }
}

export default class ArrayQueue {
  constructor() {
    this.head = null;
    this.tail = null;
    this.length = 0;
  }

  /**
   * Accepts an array and adds each element as a separate node.
   */
  enqueue(elements) {
    if (!Array.isArray(elements)) {
      throw new Error("Input must be an array");
    }

    for (const item of elements) {
      const newNode = new Node(item);

      if (!this.head) {
        this.head = newNode;
        this.tail = newNode;
      } else {
        this.tail.next = newNode;
        this.tail = newNode;
      }
      this.length++;
    }
  }

  /**
   * Removes and returns the first element in the queue.
   */
  dequeue() {
    if (this.isEmpty()) return null;

    const value = this.head.value;
    this.head = this.head.next;
    this.length--;

    if (this.length === 0) {
      this.tail = null;
    }

    return value;
  }

  /**
   * Checks if the queue is empty.
   */
  isEmpty() {
    return this.length === 0;
  }
}
