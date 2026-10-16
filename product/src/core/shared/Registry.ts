/**
 * A lookup of interchangeable strategies by id — folder kinds, lesson modes,
 * source types. New variants are added by registering them, never by editing
 * a switch statement somewhere else (open/closed).
 */
export class Registry<T extends { readonly id: string }> {
  private readonly items = new Map<string, T>();

  constructor(private readonly name: string, items: readonly T[] = []) {
    items.forEach((item) => this.register(item));
  }

  register(item: T): this {
    if (this.items.has(item.id)) {
      throw new Error(`${this.name} "${item.id}" is already registered.`);
    }
    this.items.set(item.id, item);
    return this;
  }

  get(id: string): T {
    const item = this.items.get(id);
    if (!item) throw new Error(`Unknown ${this.name} "${id}".`);
    return item;
  }

  has(id: string): boolean {
    return this.items.has(id);
  }

  all(): T[] {
    return [...this.items.values()];
  }
}
