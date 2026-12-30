/** Кэш одного снимка с single-flight загрузкой (порт ShopCache из FastAPI). */
export class ShopCache<T> {
  private value: T | undefined;
  private hasValue = false;
  private expires = 0;
  private pending: Promise<T> | null = null;

  constructor(private readonly ttlMs: number) {}

  peek(): T | undefined {
    return this.hasValue ? this.value : undefined;
  }

  async get(load: () => Promise<T>, fresh = false): Promise<T> {
    if (this.pending) return this.pending;
    if (!fresh && this.hasValue && performance.now() < this.expires) {
      return this.value as T;
    }
    const pending = (async () => {
      try {
        const value = await load();
        this.value = value;
        this.hasValue = true;
        this.expires = performance.now() + this.ttlMs;
        return value;
      } finally {
        this.pending = null;
      }
    })();
    this.pending = pending;
    return pending;
  }

  reset(): void {
    this.value = undefined;
    this.hasValue = false;
    this.expires = 0;
    this.pending = null;
  }
}
