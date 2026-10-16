import type { TutorPayload, WireAttachment, WireFocus, WireSource } from "../wire";
import type { MarkerSource } from "./answerParts";
import { fill, promptFile } from "./promptFiles";

/**
 * The tutor's prompt, in a shape every provider can turn into its own API's
 * request. It is the same whichever model answers.
 */
export interface TutorPrompt {
  /** The system prompt: prompts/tutor.md with its mode and chat files filled in. */
  instructions: string;
  /** Every source's text, in a <sources> block. The same turn after turn, so providers can cache it. */
  sources: string;
  /** The conversation so far. Always starts with the student. */
  history: { role: "student" | "tutor"; text: string }[];
  /** The student's new message, in parts: the open page and attached pages (if any), then the question. */
  latest: string[];
  /** Source keys (S1, S2…) to sources, for reading the page markers in the answer. */
  keys: ReadonlyMap<string, MarkerSource>;
}

export class PromptFileMissing extends Error {}

/** Server only: builds the prompt from the prompt files and what the browser sent. */
export async function composePrompt(p: TutorPayload): Promise<TutorPrompt> {
  const values = {
    session_title: p.session.title,
    session_kind: p.session.kind.toLowerCase(),
    mode_name: p.session.mode,
    mode_summary: p.session.modeSummary,
    chat_name: p.thread.label,
  };

  const [main, mode, chat] = await Promise.all([
    promptFile("tutor"),
    promptFile(`modes/${p.session.modeId}`),
    promptFile(`chats/${p.thread.id}`),
  ]);
  if (main === null) throw new PromptFileMissing("prompts/tutor.md is missing, so the tutor has no instructions.");

  const instructions = fill(
    main,
    {
      ...values,
      mode_instructions: mode ? fill(mode, values, `modes/${p.session.modeId}`) : "",
      chat_instructions: chat ? fill(chat, values, `chats/${p.thread.id}`) : "",
    },
    "tutor",
  )
    // A mode or chat without a file leaves an empty line behind.
    .replace(/\n{3,}/g, "\n\n");

  // Each source in context gets a short key, which the page markers use.
  const keyOf = new Map(p.sources.map((s, i) => [s.id, `S${i + 1}`]));
  const keys = new Map(
    p.sources.map((s, i) => [`S${i + 1}`, { sourceId: s.id, count: s.pages?.length ?? 0 }]),
  );

  const latest: string[] = [];
  const open = p.focus && openPage(p.focus, p.sources, keyOf);
  if (open) latest.push(open);
  if (p.attached.length > 0) latest.push(attachedPages(p.attached, keyOf));
  latest.push(p.question);

  return { instructions, sources: sourcesBlock(p.sources, keyOf), history: history(p, keyOf), latest, keys };
}

function history(p: TutorPayload, keyOf: ReadonlyMap<string, string>): TutorPrompt["history"] {
  const turns: TutorPrompt["history"] = [];
  // The chat opens with the tutor's greeting, but the conversation must start with the student.
  if (p.history[0]?.role === "tutor") turns.push({ role: "student", text: "(The student opened the session.)" });
  for (const m of p.history) {
    if (m.role === "tutor") {
      // Parts of an answer are replayed with the marker that turned the viewer.
      const key = m.shows && keyOf.get(m.shows.sourceId);
      const head = m.shows ? (key ? `[[${key}/${m.shows.number}]]\n` : `(Showed ${m.shows.label})\n`) : "";
      turns.push({ role: "tutor", text: head + m.body });
    } else {
      const notes = [m.askedOn && `Asked on ${m.askedOn}`, m.pointedAt && `pointing at ${m.pointedAt}`].filter(Boolean);
      turns.push({ role: "student", text: notes.length ? `(${notes.join("; ")})\n${m.body}` : m.body });
    }
  }
  return turns;
}

function sourcesBlock(sources: readonly WireSource[], keyOf: ReadonlyMap<string, string>): string {
  if (sources.length === 0) {
    return "<sources>\nNone. The student has taken every source out of this chat, so there is nothing to answer from. Tell them to tick “Use in chat” on a source.\n</sources>";
  }
  const body = sources.map((s) => {
    const head = `<source key="${keyOf.get(s.id)}" title=${attr(s.title)} detail=${attr(s.detail)}>`;
    let content: string;
    if (s.pages) {
      const unit = s.unit ?? "page";
      content = s.pages.map((text, i) => `<${unit} number="${i + 1}">\n${text.trim()}\n</${unit}>`).join("\n");
    } else {
      content = s.text?.trim() || "(No text could be read from this source; you only know its title.)";
    }
    const note = s.truncated ? `\n(${s.truncated})` : "";
    return `${head}\n${content}${note}\n</source>`;
  });
  return `<sources>\n${body.join("\n")}\n</sources>`;
}

function openPage(focus: WireFocus, sources: readonly WireSource[], keyOf: ReadonlyMap<string, string>): string | null {
  const source = sources.find((s) => s.id === focus.sourceId);
  if (!source) return null;
  const where = focus.location
    ? `${focus.location.unit} ${focus.location.number} of ${focus.location.count}`
    : "the whole source";
  const text = focus.text?.trim() ? `\n${focus.text.trim()}\n` : "\n(No text on this page.)\n";
  return `<open_page source="${keyOf.get(source.id)}" title=${attr(source.title)} at=${attr(where)}>${text}</open_page>`;
}

function attachedPages(attached: readonly WireAttachment[], keyOf: ReadonlyMap<string, string>): string {
  const pages = attached.map((a) => {
    const key = keyOf.get(a.sourceId);
    const source = key ? `source="${key}" ` : "";
    const text = a.text.trim() || "(No text on this page.)";
    return `<page ${source}title=${attr(a.title)} at=${attr(`${a.unit} ${a.number} of ${a.count}`)}>\n${text}\n</page>`;
  });
  return `<attached_pages>\n${pages.join("\n")}\n</attached_pages>`;
}

function attr(value: string): string {
  return `"${value.replace(/"/g, "'")}"`;
}
