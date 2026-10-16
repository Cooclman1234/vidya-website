import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Server only. Reads the tutor's prompt files from /prompts (see
 * prompts/README.md). In development they are read fresh for every question,
 * so editing a prompt needs no restart; in production each is read once.
 */

const DIR = path.join(process.cwd(), "prompts");
const RELOAD = process.env.NODE_ENV !== "production";
const cache = new Map<string, Promise<string | null>>();

/** A prompt file's text, or null when there is no such file. `name` is e.g. "modes/teach". */
export function promptFile(name: string): Promise<string | null> {
  // Names come partly from the browser (mode and chat ids): letters, digits, dashes, one folder.
  if (!/^([a-z0-9-]+\/)?[a-z0-9-]+$/i.test(name)) return Promise.resolve(null);
  let text = RELOAD ? undefined : cache.get(name);
  if (!text) {
    text = readFile(path.join(DIR, `${name}.md`), "utf8").then(
      (raw) => raw.trim(),
      (error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return null;
        throw error;
      },
    );
    if (!RELOAD) cache.set(name, text);
  }
  return text;
}

/** Replaces {{name}} placeholders. Unknown ones are left in place, with a warning. */
export function fill(template: string, values: Readonly<Record<string, string>>, file: string): string {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (match, key: string) => {
    if (key in values) return values[key];
    console.warn(`[tutor] prompts/${file}.md: unknown placeholder ${match}`);
    return match;
  });
}
