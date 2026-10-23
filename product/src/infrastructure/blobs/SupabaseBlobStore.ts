import type { SupabaseClient } from "@vidya/auth";
import type { BlobStore } from "@/application/ports";
import { dataErrorFrom } from "../supabase/DataError";

/**
 * Keeps uploaded files in Supabase Storage, in the private `sources` bucket,
 * under the learner's own folder: `<user id>/<key>`. Storage's rules let a
 * learner reach only their own folder.
 */
export class SupabaseBlobStore implements BlobStore {
  constructor(
    private readonly db: SupabaseClient,
    private readonly userId: string,
    private readonly bucket = "sources",
  ) {}

  private path(key: string) {
    return `${this.userId}/${key}`;
  }

  async put(key: string, blob: Blob): Promise<void> {
    const { error } = await this.db.storage.from(this.bucket).upload(this.path(key), blob, {
      upsert: true,
      contentType: blob.type || "application/octet-stream",
    });
    if (error) throw dataErrorFrom(error, "store the file");
  }

  async get(key: string): Promise<Blob | undefined> {
    const { data, error } = await this.db.storage.from(this.bucket).download(this.path(key));
    if (error) {
      // A file that was never stored (a link, a note, a reading not made yet) isn't an error.
      if (isMissing(error)) return undefined;
      throw dataErrorFrom(error, "open the file");
    }
    return data ?? undefined;
  }

  async remove(key: string): Promise<void> {
    const { error } = await this.db.storage.from(this.bucket).remove([this.path(key)]);
    if (error) throw dataErrorFrom(error, "delete the file");
  }
}

function isMissing(error: { message: string; status?: number; statusCode?: string; code?: string }): boolean {
  return (
    error.status === 404 ||
    error.statusCode === "404" ||
    error.code === "NoSuchKey" ||
    /not.?found/i.test(error.message)
  );
}

/**
 * A store in front of another, keeping a copy of what it reads (decorator):
 * files are downloaded once per browser, then read from the copy. The copy is
 * only a cache; the store behind it is the record.
 */
export class CachedBlobStore implements BlobStore {
  constructor(
    private readonly store: BlobStore,
    private readonly cache: BlobStore,
  ) {}

  async put(key: string, blob: Blob): Promise<void> {
    await this.store.put(key, blob);
    await this.cache.put(key, blob).catch(() => {});
  }

  async get(key: string): Promise<Blob | undefined> {
    const cached = await this.cache.get(key).catch(() => undefined);
    if (cached) return cached;
    const blob = await this.store.get(key);
    if (blob) await this.cache.put(key, blob).catch(() => {});
    return blob;
  }

  async remove(key: string): Promise<void> {
    await this.cache.remove(key).catch(() => {});
    await this.store.remove(key);
  }
}
