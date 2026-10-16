import { describeLocation, type FocusMark } from "@/core/chat/SourceFocus";
import { TutorError, type Tutor, type TutorAnswerPart, type TutorModel, type TutorRequest } from "@/core/chat/Tutor";
import type { SourceTextReader } from "./SourceTextReader";
import {
  TUTOR_ENDPOINT,
  type TutorModelsResponse,
  type TutorPayload,
  type TutorStreamEvent,
  type WireMessage,
} from "./wire";

/**
 * The tutor backed by the app's /api/tutor route, which holds the API keys and
 * calls whichever model is picked (Claude models today). It runs in the
 * browser: it gathers the sources' text and the open page, sends them with the
 * question, and streams the answer back.
 */
export class RemoteTutor implements Tutor {
  readonly name = "Tutor";

  constructor(
    private readonly reader: SourceTextReader,
    private readonly endpoint = TUTOR_ENDPOINT,
  ) {}

  async models(): Promise<readonly TutorModel[]> {
    try {
      const response = await fetch(this.endpoint, { cache: "no-store" });
      if (!response.ok) return [];
      return ((await response.json()) as TutorModelsResponse).models;
    } catch {
      return [];
    }
  }

  async respond(
    request: TutorRequest,
    onUpdate?: (soFar: readonly TutorAnswerPart[]) => void,
  ): Promise<TutorAnswerPart[]> {
    const payload = await this.payload(request);
    const response = await fetch(this.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {
      throw new TutorError("The tutor couldn’t be reached. Check that the app is running and ask again.");
    });

    if (!response.ok || !response.body) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new TutorError(body?.message ?? "The tutor had a problem answering. Ask again in a moment.");
    }

    // What a page is called, and how many there are, to mark each part with its page.
    const paged = new Map(payload.sources.map((s) => [s.id, { unit: s.unit ?? "page", count: s.pages?.length ?? 0 }]));
    const parts: TutorAnswerPart[] = [{ text: "", shows: null }];
    const soFar = () =>
      parts.map((part) => ({ ...part, text: part.text.trim() })).filter((part) => part.text || part.shows);

    for await (const event of readEvents(response.body)) {
      if (event.type === "part") {
        const page = paged.get(event.sourceId);
        const shows = page && {
          sourceId: event.sourceId,
          location: { unit: page.unit, number: event.number, count: page.count },
        };
        const current = parts[parts.length - 1];
        // A part that hasn't said anything yet takes the page; otherwise a new part starts.
        if (!current.text.trim() && !current.shows) current.shows = shows ?? null;
        else parts.push({ text: "", shows: shows ?? null });
        onUpdate?.(soFar());
      } else if (event.type === "text") {
        parts[parts.length - 1].text += event.text;
        onUpdate?.(soFar());
      } else if (event.type === "error") {
        throw new TutorError(event.message);
      }
    }

    const answer = soFar().filter((part) => part.text);
    if (answer.length === 0) throw new TutorError("The tutor didn’t answer. Ask again.");
    return answer;
  }

  private async payload({
    session,
    thread,
    sources,
    focus,
    attached,
    history,
    question,
    modelId,
  }: TutorRequest): Promise<TutorPayload> {
    const titles = new Map([...sources, ...attached.map((a) => a.source)].map((s) => [s.id, s.title]));
    const label = (mark: FocusMark) => {
      const title = titles.get(mark.sourceId);
      const where = title ? `“${title}”` : "a source no longer in the chat";
      return mark.location ? `${describeLocation(mark.location)} of ${where}` : where;
    };

    return {
      model: modelId,
      session: {
        title: session.title,
        kind: session.kind.label,
        mode: session.mode.label,
        modeSummary: session.mode.summary,
        modeId: session.mode.id,
      },
      thread: { id: thread.id, label: thread.label(session) },
      sources: await Promise.all(sources.map((s) => this.reader.textOf(s))),
      focus: focus && {
        sourceId: focus.sourceId,
        location: focus.location,
        text: focus.text,
      },
      attached: await Promise.all(
        attached.map(async ({ source, location }) => {
          const read = await this.reader.textOf(source);
          return {
            sourceId: source.id,
            title: source.title,
            unit: location.unit,
            number: location.number,
            count: location.count,
            text: read.pages?.[location.number - 1] ?? read.text ?? "",
          };
        }),
      ),
      history: history.map((m): WireMessage => {
        if (m.role === "tutor") {
          const shows = m.focus?.location
            ? { sourceId: m.focus.sourceId, number: m.focus.location.number, label: label(m.focus) }
            : undefined;
          return { role: m.role, body: m.body, shows };
        }
        return {
          role: m.role,
          body: m.body,
          askedOn: m.focus ? label(m.focus) : undefined,
          pointedAt: m.attached.length ? m.attached.map(label).join(", ") : undefined,
        };
      }),
      question,
    };
  }
}

/** Splits the route's newline-delimited JSON stream into events. */
async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<TutorStreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    let newline: number;
    while ((newline = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (line) yield JSON.parse(line) as TutorStreamEvent;
    }
    if (done) break;
  }
  if (buffer.trim()) yield JSON.parse(buffer) as TutorStreamEvent;
}
