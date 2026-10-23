/**
 * A string-keyed JSON store for small per-browser settings (see Preferences).
 * The learner's records live in Supabase, not here.
 */
export interface KeyValueStore {
  read<T>(key: string): T | undefined;
  write<T>(key: string, value: T): void;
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
    } catch {
      // Storage full or blocked (some private modes): the setting just isn't remembered.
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
