import { describeLocation, type FocusMark } from "@/core/chat/SourceFocus";
import type { ChatMessage } from "@/core/chat/ChatMessage";
import {
  TutorError,
  type LessonPlanDraft,
  type LessonPlanRequest,
  type PrerequisiteCheckRequest,
  type AnswerReceipt,
  type Tutor,
  type TutorAnswer,
  type TutorAnswerPart,
  type TutorModel,
  type TutorRequest,
} from "@/core/chat/Tutor";
import type { LessonPlan, PrerequisiteResult } from "@/core/lesson/LessonPlan";
import type { Source } from "@/core/source/Source";
import type { SourceTextReader } from "./SourceTextReader";
import {
  CHECK_ENDPOINT,
  PLAN_ENDPOINT,
  TUTOR_ENDPOINT,
  type CheckPayload,
  type CheckResponse,
  type PlanPayload,
  type PlanStreamEvent,
  type TutorModelsResponse,
  type TutorPayload,
  type TutorStreamEvent,
  type WireLessonPlan,
  type WireMessage,
  type WireSource,
} from "./wire";

/** How much of the rest of the course folder (text) goes into planning: about 150k tokens. */
const MAX_EARLIER_CHARS = 600_000;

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
    private readonly planEndpoint = PLAN_ENDPOINT,
    private readonly checkEndpoint = CHECK_ENDPOINT,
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
  ): Promise<TutorAnswer> {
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
    // Every text event, joined, as the route sent it: what its receipt vouches for.
    let said = "";
    let receipt: AnswerReceipt | null = null;
    const soFar = () =>
      parts.map((part) => ({ ...part, text: part.text.trim() })).filter((part) => part.text || part.shows);

    for await (const event of readEvents<TutorStreamEvent>(response.body)) {
      if (event.type === "step") {
        // A step starts a new part, which its page marker (next) then marks.
        const current = parts[parts.length - 1];
        if (!current.text.trim() && !current.shows && current.step === undefined) current.step = event.number - 1;
        else parts.push({ text: "", shows: null, step: event.number - 1 });
        onUpdate?.(soFar());
      } else if (event.type === "part") {
        const page = paged.get(event.sourceId);
        const shows = page && {
          sourceId: event.sourceId,
          location: { unit: page.unit, number: event.number, count: page.count },
        };
        const current = parts[parts.length - 1];
        // A part that hasn't said anything (or shown a page) yet takes the page; otherwise a new part starts.
        if (!current.text.trim() && !current.shows) current.shows = shows ?? null;
        else parts.push({ text: "", shows: shows ?? null });
        onUpdate?.(soFar());
      } else if (event.type === "text") {
        parts[parts.length - 1].text += event.text;
        said += event.text;
        onUpdate?.(soFar());
      } else if (event.type === "receipt") {
        receipt = {
          receipt: event.receipt,
          issuedAt: event.issuedAt,
          said,
          offered: event.offered,
          modelId: event.modelId,
        };
      } else if (event.type === "error") {
        throw new TutorError(event.message);
      }
    }

    const answer = soFar().filter((part) => part.text);
    if (answer.length === 0) throw new TutorError("The tutor didn’t answer. Ask again.");
    return { parts: answer, receipt };
  }

  async plan(request: LessonPlanRequest, onProgress?: (note: string) => void): Promise<LessonPlanDraft> {
    const sources = await Promise.all(request.sources.map((s) => this.reader.textOf(s)));
    const earlier = await this.earlier(request.earlier);
    const payload: PlanPayload = { model: request.modelId, session: sessionOf(request.session), sources, earlier };
    const response = await fetch(this.planEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {
      throw new TutorError("The tutor couldn’t be reached. Check that the app is running and try again.");
    });
    if (!response.ok || !response.body) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      throw new TutorError(body?.message ?? "The tutor had a problem planning the lesson. Try again in a moment.");
    }

    let thinking = "";
    for await (const event of readEvents<PlanStreamEvent>(response.body)) {
      if (event.type === "note") {
        thinking += event.text;
        onProgress?.(thinking);
      } else if (event.type === "error") {
        throw new TutorError(event.message);
      } else if (event.type === "plan") {
        return draftOf(event.plan, sources, earlier);
      }
    }
    throw new TutorError("The tutor stopped before the plan was ready. Try again.");
  }

  /**
   * The rest of the course folder, text only, in title order (Lecture 01,
   * Lecture 02…), up to MAX_EARLIER_CHARS; what is past it is left out.
   */
  private async earlier(sources: readonly Source[]): Promise<WireSource[]> {
    const ordered = [...sources].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
    const read: WireSource[] = [];
    let total = 0;
    for (const source of ordered) {
      const text = await this.reader.textOnly(source).catch(() => null);
      if (!text) continue;
      const size = (text.pages ?? [text.text ?? ""]).reduce((n, page) => n + page.length, 0);
      if (total + size > MAX_EARLIER_CHARS) break;
      total += size;
      read.push(text);
    }
    return read;
  }

  async checkAnswer(request: PrerequisiteCheckRequest): Promise<PrerequisiteResult> {
    const { plan, index } = request;
    const item = plan.prerequisites[index];
    if (!item) throw new TutorError("That question isn't in the lesson's check.");
    // The earlier page the question points to, for the judge to compare against.
    const source = item.taughtIn && request.earlier.find((s) => s.id === item.taughtIn!.sourceId);
    const pages =
      source && item.taughtIn
        ? [
            await this.reader.textOnly(source).then((read) => ({
              sourceId: source.id,
              title: source.title,
              number: item.taughtIn!.location.number,
              text: read.pages?.[item.taughtIn!.location.number - 1] ?? read.text ?? "",
            })),
          ]
        : [];
    const payload: CheckPayload = {
      model: request.modelId,
      sessionId: request.session.id,
      session: sessionOf(request.session),
      prerequisites: [(wirePlan(plan).prerequisites ?? [])[index]],
      answers: [plan.check.answers[index] ?? ""],
      pages,
    };
    const response = await fetch(this.checkEndpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {
      throw new TutorError("The tutor couldn’t be reached. Check that the app is running and try again.");
    });
    const body = (await response.json().catch(() => null)) as CheckResponse | null;
    if (!response.ok || !body || !("results" in body) || !body.results[0]) {
      throw new TutorError(body && "message" in body ? body.message : "This answer couldn’t be checked. Try again.");
    }
    return body.results[0];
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
    lesson,
  }: TutorRequest): Promise<TutorPayload> {
    const titles = new Map([...sources, ...attached.map((a) => a.source)].map((s) => [s.id, s.title]));
    const label = (mark: FocusMark) => {
      const title = titles.get(mark.sourceId);
      const where = title ? `“${title}”` : "a source no longer in the chat";
      return mark.location ? `${describeLocation(mark.location)} of ${where}` : where;
    };

    return {
      model: modelId,
      sessionId: session.id,
      session: sessionOf(session),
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
          return { role: m.role, body: m.body, shows, step: m.step === null ? undefined : m.step + 1 };
        }
        return {
          role: m.role,
          body: m.body,
          askedOn: m.focus ? label(m.focus) : undefined,
          pointedAt: m.attached.length ? m.attached.map(label).join(", ") : undefined,
        };
      }),
      question,
      lesson: lesson && {
        plan: wirePlan(lesson.plan),
        position: lesson.plan.position,
        move: lesson.move,
        ...(lesson.move === "explain" ? { readAlone: readAlone(lesson.plan, history) } : {}),
      },
    };
  }
}

function sessionOf(session: TutorRequest["session"]): TutorPayload["session"] {
  return {
    title: session.title,
    kind: session.kind.label,
    mode: session.mode.label,
    modeSummary: session.mode.summary,
    modeId: session.mode.id,
  };
}

function wirePlan(plan: LessonPlan): WireLessonPlan {
  return {
    destination: plan.destination,
    assumes: plan.assumes,
    orderNote: plan.orderNote,
    story: plan.story,
    steps: plan.steps.map(({ location, ...step }) => ({ ...step, number: location.number })),
    skipped: plan.skipped.map(({ location, ...page }) => ({ ...page, number: location.number })),
    builds: plan.builds.map((build) => ({ ...build })),
    prerequisites: plan.prerequisites.map((item, i) => ({
      concept: item.concept,
      neededFor: item.neededFor,
      question: item.question,
      taughtIn: item.taughtIn && { sourceId: item.taughtIn.sourceId, number: item.taughtIn.location.number },
      taughtWhere: item.taughtWhere,
      conceptId: item.conceptId ?? null,
      ...(plan.check.results?.[i] ? { answer: plan.check.answers[i] ?? "", result: { ...plan.check.results[i]! } } : {}),
    })),
  };
}

/**
 * The steps (1-based) the student went through on their own since the last
 * explanation, before the current one: those after the last step the tutor
 * started, up to the current step.
 */
function readAlone(plan: LessonPlan, history: readonly ChatMessage[]): number[] {
  const explained = history.flatMap((m) => (m.role === "tutor" && m.step !== null ? [m.step] : []));
  const last = explained.length ? explained[explained.length - 1] : -1;
  const from = last < plan.position ? last + 1 : plan.position;
  return Array.from({ length: Math.max(0, plan.position - from) }, (_, i) => from + i + 1).filter(
    (step) => !explained.includes(step - 1),
  );
}

/** The route's plan, with each slide's place in its source (what a page is called, how many there are). */
function draftOf(plan: WireLessonPlan, sources: readonly WireSource[], earlier: readonly WireSource[]): LessonPlanDraft {
  const byId = new Map([...sources, ...earlier].map((s) => [s.id, s]));
  const locate = (sourceId: string, number: number) => {
    const source = byId.get(sourceId);
    return { unit: source?.unit ?? "page", number, count: source?.pages?.length ?? 1 };
  };
  return {
    destination: plan.destination,
    assumes: plan.assumes,
    orderNote: plan.orderNote,
    story: plan.story,
    steps: plan.steps.map(({ number, ...step }) => ({ ...step, location: locate(step.sourceId, number) })),
    skipped: plan.skipped.map(({ number, ...page }) => ({ ...page, location: locate(page.sourceId, number) })),
    builds: (plan.builds ?? []).map((build) => ({ ...build })),
    prerequisites: (plan.prerequisites ?? []).map(({ taughtIn, ...item }) => ({
      ...item,
      taughtIn: taughtIn && { sourceId: taughtIn.sourceId, location: locate(taughtIn.sourceId, taughtIn.number) },
    })),
  };
}

/** Splits a route's newline-delimited JSON stream into events. */
async function* readEvents<E>(body: ReadableStream<Uint8Array>): AsyncGenerator<E> {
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
      if (line) yield JSON.parse(line) as E;
    }
    if (done) break;
  }
  if (buffer.trim()) yield JSON.parse(buffer) as E;
}
