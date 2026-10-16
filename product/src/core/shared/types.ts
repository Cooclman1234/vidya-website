/**
 * The small vocabulary every layer shares.
 *
 * `core/` is the domain: plain TypeScript with no React, no browser APIs and no
 * storage. Everything above it (application services, infrastructure, UI)
 * depends on these types; nothing here depends on anything above it.
 */

export type Id = string;

/** Anything that can be stored and looked up by id. */
export interface Identifiable {
  readonly id: Id;
}

/**
 * Converts a domain object to a plain, JSON-safe snapshot and back.
 * Repositories persist snapshots; the rest of the app only sees entities.
 */
export interface Codec<TEntity, TSnapshot> {
  encode(entity: TEntity): TSnapshot;
  decode(snapshot: TSnapshot): TEntity;
}

/** Thrown when input breaks a domain rule. The message is shown to the user. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function createId(prefix: string): Id {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${random}`;
}

/** Trims and checks a required text field. */
export function requireText(value: string, field: string, max: number): string {
  const text = value.trim();
  if (!text) throw new ValidationError(`${field} is required.`);
  if (text.length > max) {
    throw new ValidationError(`${field} must be ${max} characters or fewer.`);
  }
  return text;
}

/** Trims an optional text field; empty becomes "". */
export function optionalText(value: string | undefined, field: string, max: number): string {
  const text = (value ?? "").trim();
  if (text.length > max) {
    throw new ValidationError(`${field} must be ${max} characters or fewer.`);
  }
  return text;
}
