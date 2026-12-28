export type TerrainPriority = 'visible' | 'stage' | 'lookahead' | 'local';

const priorityOf: Readonly<Record<TerrainPriority, number>> = {
  visible: 0,
  lookahead: 1,
  stage: 2,
  local: 3,
};

interface Request<T> {
  id: number;
  priority: TerrainPriority;
  value: T;
}

/** One bake at a time: a field holds several full-resolution scratch arrays. An async worker
 * handler alone is not serial, because it can accept another request while awaiting PNGs. */
export class TerrainQueue<T> {
  private sequence = 0;
  private current?: Request<T>;
  private readonly waiting: Request<T>[] = [];
  private stopped = false;

  constructor(private readonly start: (id: number, value: T) => void) {}

  request(value: T, priority: TerrainPriority): number {
    const item = { id: ++this.sequence, priority, value };
    if (!this.stopped) {
      this.waiting.push(item);
      this.advance();
    }
    return item.id;
  }

  promote(id: number, priority: TerrainPriority): void {
    const item = this.waiting.find((item) => item.id === id);
    if (item && priorityOf[priority] < priorityOf[item.priority]) item.priority = priority;
  }

  discardQueued(match: (value: T, priority: TerrainPriority) => boolean): readonly T[] {
    const discarded: T[] = [];
    for (let i = this.waiting.length - 1; i >= 0; i--) {
      const item = this.waiting[i];
      if (match(item.value, item.priority)) {
        this.waiting.splice(i, 1);
        discarded.push(item.value);
      }
    }
    return discarded;
  }

  active(id: number): T | undefined {
    return this.current?.id === id ? this.current.value : undefined;
  }

  finish(id: number): void {
    if (this.current?.id !== id) return;
    this.current = undefined;
    this.advance();
  }

  stop(): void {
    this.stopped = true;
    this.current = undefined;
    this.waiting.length = 0;
  }

  private advance(): void {
    if (this.current || !this.waiting.length || this.stopped) return;
    let next = 0;
    for (let i = 1; i < this.waiting.length; i++) {
      if (priorityOf[this.waiting[i].priority] < priorityOf[this.waiting[next].priority]) next = i;
    }
    this.current = this.waiting.splice(next, 1)[0];
    this.start(this.current.id, this.current.value);
  }
}
