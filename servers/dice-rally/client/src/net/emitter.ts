type Fn = (...args: any[]) => void;

export class Emitter {
  private listeners = new Map<string, Set<Fn>>();
  on(ev: string, fn: Fn): this {
    if (!this.listeners.has(ev)) this.listeners.set(ev, new Set());
    this.listeners.get(ev)!.add(fn);
    return this;
  }
  off(ev: string, fn?: Fn): this {
    if (!fn) this.listeners.delete(ev);
    else this.listeners.get(ev)?.delete(fn);
    return this;
  }
  protected fire(ev: string, ...args: any[]): void {
    for (const fn of [...(this.listeners.get(ev) ?? [])]) {
      try {
        fn(...args);
      } catch (err) {
        console.error(err);
      }
    }
  }
}

/** socket.io 클라이언트와 같은 모양(emit/on/off/connected) */
export interface SocketLike {
  connected: boolean;
  id?: string;
  emit(ev: string, data?: unknown, cb?: (res: any) => void): unknown;
  on(ev: string, fn: Fn): unknown;
  off(ev: string, fn?: Fn): unknown;
}
