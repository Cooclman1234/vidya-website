import type { ChangeFeed, Repository, Topic } from "@/application/ports";
import type { Codec, Id, Identifiable } from "@/core/shared/types";
import type { KeyValueStore } from "../storage/KeyValueStore";

type Table<S> = Record<Id, S>;

/**
 * A repository over a KeyValueStore: one key per collection, holding every
 * snapshot by id. Entities go through a Codec on the way in and out, so the
 * store only ever sees plain JSON.
 *
 * Methods are async although the store is not, so the same interface fits a
 * network-backed implementation later.
 */
export class StoredRepository<T extends Identifiable, S> implements Repository<T> {
  constructor(
    private readonly topic: Topic,
    private readonly store: KeyValueStore,
    private readonly codec: Codec<T, S>,
    private readonly feed: ChangeFeed,
    private readonly version = 1,
  ) {}

  private get key() {
    return `${this.topic}.v${this.version}`;
  }

  private readTable(): Table<S> {
    return this.store.read<Table<S>>(this.key) ?? {};
  }

  private writeTable(table: Table<S>): void {
    this.store.write(this.key, table);
    this.feed.publish(this.topic);
  }

  /** Decodes every row, skipping any that no longer decode (e.g. a removed type). */
  private decodeAll(table: Table<S>): T[] {
    const items: T[] = [];
    for (const snapshot of Object.values(table)) {
      try {
        items.push(this.codec.decode(snapshot));
      } catch (error) {
        console.warn(`[vidya] skipped an unreadable ${this.topic} record`, error);
      }
    }
    return items;
  }

  async all(): Promise<T[]> {
    return this.decodeAll(this.readTable());
  }

  async get(id: Id): Promise<T | undefined> {
    const snapshot = this.readTable()[id];
    if (!snapshot) return undefined;
    try {
      return this.codec.decode(snapshot);
    } catch {
      return undefined;
    }
  }

  async where(predicate: (item: T) => boolean): Promise<T[]> {
    return (await this.all()).filter(predicate);
  }

  async save(item: T): Promise<void> {
    await this.saveMany([item]);
  }

  async saveMany(items: readonly T[]): Promise<void> {
    if (items.length === 0) return;
    const table = this.readTable();
    items.forEach((item) => (table[item.id] = this.codec.encode(item)));
    this.writeTable(table);
  }

  async remove(id: Id): Promise<void> {
    const table = this.readTable();
    if (!(id in table)) return;
    delete table[id];
    this.writeTable(table);
  }

  async removeWhere(predicate: (item: T) => boolean): Promise<void> {
    const table = this.readTable();
    const doomed = this.decodeAll(table).filter(predicate);
    if (doomed.length === 0) return;
    doomed.forEach((item) => delete table[item.id]);
    this.writeTable(table);
  }
}
