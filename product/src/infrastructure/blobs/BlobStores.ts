import type { BlobStore } from "@/application/ports";

/**
 * Keeps uploaded files in IndexedDB, which (unlike localStorage) can hold
 * binary data of real size. Opens the database lazily on first use.
 */
export class IndexedDbBlobStore implements BlobStore {
  private db?: Promise<IDBDatabase>;

  constructor(
    private readonly dbName = "vidya",
    private readonly storeName = "blobs",
  ) {}

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(this.storeName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return this.db;
  }

  private async run<R>(
    mode: IDBTransactionMode,
    action: (store: IDBObjectStore) => IDBRequest<R>,
  ): Promise<R> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const request = action(db.transaction(this.storeName, mode).objectStore(this.storeName));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async put(key: string, blob: Blob): Promise<void> {
    await this.run("readwrite", (s) => s.put(blob, key));
  }

  async get(key: string): Promise<Blob | undefined> {
    const result = await this.run<unknown>("readonly", (s) => s.get(key));
    return result instanceof Blob ? result : undefined;
  }

  async remove(key: string): Promise<void> {
    await this.run("readwrite", (s) => s.delete(key));
  }
}

/** Fallback when IndexedDB is unavailable (server render, some private modes). */
export class MemoryBlobStore implements BlobStore {
  private readonly blobs = new Map<string, Blob>();

  async put(key: string, blob: Blob) {
    this.blobs.set(key, blob);
  }

  async get(key: string) {
    return this.blobs.get(key);
  }

  async remove(key: string) {
    this.blobs.delete(key);
  }
}
