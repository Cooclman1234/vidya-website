/** A string-keyed JSON store. The seam between repositories and the browser. */
export interface KeyValueStore {
  read<T>(key: string): T | undefined;
  write<T>(key: string, value: T): void;
}

export class StorageFullError extends Error {
  constructor() {
    super("Your browser's storage for Vidya is full. Remove some sources and try again.");
    this.name = "StorageFullError";
  }
}

/**
 * Backed by window.localStorage. Touches `window` only when called, so it can
 * be constructed during server rendering without breaking.
 */
export class LocalStorageStore implements KeyValueStore {
  constructor(private readonly namespace: string) {}

  private key(key: string) {
    return `${this.namespace}:${key}`;
  }

  read<T>(key: string): T | undefined {
    if (typeof window === "undefined") return undefined;
    try {
      const raw = window.localStorage.getItem(this.key(key));
      return raw ? (JSON.parse(raw) as T) : undefined;
    } catch {
      return undefined;
    }
  }

  write<T>(key: string, value: T): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(this.key(key), JSON.stringify(value));
    } catch (error) {
      if (error instanceof DOMException && error.name === "QuotaExceededError") {
        throw new StorageFullError();
      }
      throw error;
    }
  }
}

/** For tests and for environments without localStorage. */
export class MemoryStore implements KeyValueStore {
  private readonly data = new Map<string, string>();

  read<T>(key: string): T | undefined {
    const raw = this.data.get(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  }

  write<T>(key: string, value: T): void {
    this.data.set(key, JSON.stringify(value));
  }
}
