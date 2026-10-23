import type { SupabaseClient } from "@vidya/auth";
import type { ChangeFeed, Repository, Topic } from "@/application/ports";
import type { Codec, Id, Identifiable } from "@/core/shared/types";
import { dataErrorFrom } from "./DataError";

/** A row of a table, as PostgREST reads and writes it. */
export type Row = Record<string, unknown>;

/**
 * How one collection's snapshots (see each entity's Codec) map to its table's
 * columns. The codec keeps the domain rules; this only renames and reshapes.
 */
export interface RowShape<S> {
  toRow(snapshot: S): Row;
  toSnapshot(row: Row): S;
}

export interface TableSpec<S> {
  table: string;
  /** The primary key column; `id` for most tables. */
  key?: string;
  /** What to select, e.g. with embedded rows: "*, session_sources(source_id, position)". */
  select?: string;
  shape: RowShape<S>;
  /** What to tell the UI changed after a write. */
  topic: Topic;
  /** What a removal changes too, through the database's cascades. */
  cascades?: readonly Topic[];
}

/**
 * A repository over one Postgres table, through Supabase. Row-level security
 * keeps every learner to their own rows, and `user_id` defaults to the
 * signed-in learner, so nothing here passes it.
 *
 * Entities go through the collection's Codec on the way in and out, so the
 * rest of the app only ever sees entities.
 */
export class SupabaseRepository<T extends Identifiable, S> implements Repository<T> {
  protected readonly key: string;

  constructor(
    protected readonly db: SupabaseClient,
    protected readonly spec: TableSpec<S>,
    protected readonly codec: Codec<T, S>,
    protected readonly feed: ChangeFeed,
  ) {
    this.key = spec.key ?? "id";
  }

  protected query() {
    return this.db.from(this.spec.table).select(this.spec.select ?? "*");
  }

  async all(): Promise<T[]> {
    return this.decodeAll(await this.run(this.query(), "load your work"));
  }

  async get(id: Id): Promise<T | undefined> {
    const rows = await this.run(this.query().eq(this.key, id).limit(1), "load your work");
    return this.decodeAll(rows)[0];
  }

  async save(item: T): Promise<void> {
    await this.saveMany([item]);
  }

  async saveMany(items: readonly T[]): Promise<void> {
    if (items.length === 0) return;
    const rows = items.map((item) => this.spec.shape.toRow(this.codec.encode(item)));
    await this.run(this.db.from(this.spec.table).upsert(rows, { onConflict: this.key }), "save your changes");
    this.feed.publish(this.spec.topic);
  }

  async remove(id: Id): Promise<void> {
    await this.run(this.db.from(this.spec.table).delete().eq(this.key, id), "delete that");
    this.publishRemoval();
  }

  protected publishRemoval(): void {
    [this.spec.topic, ...(this.spec.cascades ?? [])].forEach((topic) => this.feed.publish(topic));
  }

  /** Counts rows without reading them. */
  protected async count(column: string, value: string): Promise<number> {
    const { count, error } = await this.db
      .from(this.spec.table)
      .select(this.key, { count: "exact", head: true })
      .eq(column, value);
    if (error) throw dataErrorFrom(error, "load your work");
    return count ?? 0;
  }

  /** Runs a query; a failure becomes a DataError the learner can read. */
  protected async run(
    query: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null; status?: number }>,
    doing: string,
  ): Promise<Row[]> {
    const { data, error, status } = await query;
    if (error) throw dataErrorFrom({ ...error, status }, doing);
    return Array.isArray(data) ? (data as Row[]) : data ? [data as Row] : [];
  }

  /** Decodes every row, skipping any that no longer decode (e.g. a removed type). */
  protected decodeAll(rows: readonly Row[]): T[] {
    const items: T[] = [];
    for (const row of rows) {
      try {
        items.push(this.codec.decode(this.spec.shape.toSnapshot(row)));
      } catch (error) {
        console.warn(`[vidya] skipped an unreadable ${this.spec.table} row`, error);
      }
    }
    return items;
  }
}
