/** A failure reading or saving the learner's data. The message is shown to them. */
export class DataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DataError";
  }
}

/** Turns a Supabase (PostgREST or Storage) error into one the learner can act on. */
export function dataErrorFrom(error: { message: string; code?: string; status?: number | string }, doing: string): DataError {
  console.error(`[vidya] ${doing}:`, error);
  const status = Number(error.status ?? 0);
  if (status === 401 || error.code === "PGRST301" || /jwt/i.test(error.message)) {
    return new DataError("You were signed out. Log in again to keep working.");
  }
  if (status === 413 || /too large|exceeded the maximum/i.test(error.message)) {
    return new DataError("That file is too big to keep (50 MB at most).");
  }
  if (error.message === "Failed to fetch" || status === 0 || status >= 500) {
    return new DataError(`Vidya couldn’t ${doing}: it couldn’t reach the server. Check your connection and try again.`);
  }
  return new DataError(`Vidya couldn’t ${doing}. Try again.`);
}
