import type {
  CheckPayload,
  PlanPayload,
  TutorPayload,
  WireAttachment,
  WireFocus,
  WireImage,
  WireLesson,
  WireLessonPlan,
  WireSource,
} from "../wire";
import type { SharedExplanation } from "@/core/learning/learning";
import type { MarkerSource } from "./answerParts";
import { fill, promptFile } from "./promptFiles";

/** A piece of a prompt: text, or a picture of a page. */
export type PromptPart = { type: "text"; text: string } | { type: "image"; image: WireImage };

/**
 * The tutor's prompt, in a shape every provider can turn into its own API's
 * request. It is the same whichever model answers.
 */
export interface TutorPrompt {
  /** The system prompt: prompts/tutor.md with its mode and chat files filled in. */
  instructions: string;
  /**
   * Every source, in a <sources> block: each page's picture and text. The
   * same turn after turn, so providers can cache it.
   */
  sources: PromptPart[];
  /**
   * In a lesson: its plan, in a <lesson_plan> block. Also the same turn after
   * turn (where the lesson is on it goes with the latest message).
   */
  plan?: string;
  /** The conversation so far. Always starts with the student. */
  history: { role: "student" | "tutor"; text: string }[];
  /** The student's new message, in parts: the open page and attached pages (if any), then the question. */
  latest: string[];
  /** Source keys (S1, S2…) to sources, for reading the page markers in the answer. */
  keys: ReadonlyMap<string, MarkerSource>;
  /** How many steps the lesson's plan has, for reading step markers; 0 outside a lesson. */
  steps: number;
}

/** A one-off request answered in a fixed JSON shape: a lesson's plan, or judging the check's answers. */
export interface StructuredPrompt {
  /** The system prompt, e.g. prompts/lesson/plan.md filled in. */
  instructions: string;
  /** The material, before the request. */
  sources: PromptPart[];
  /** What to do now. */
  request: string;
  /** How hard to think: planning is worth thinking hard about; judging answers less so. */
  effort: "high" | "medium";
}

/** The prompt that works out a lesson's plan. */
export interface PlanPrompt extends StructuredPrompt {
  keys: ReadonlyMap<string, MarkerSource>;
  /** E1, E2… to the earlier material's sources, for the plan's prerequisites. */
  earlierKeys: ReadonlyMap<string, MarkerSource>;
}

export class PromptFileMissing extends Error {}

/** Claude takes up to 600 images in one request; stay well under it. */
const MAX_PICTURES_PER_REQUEST = 500;

/**
 * Server only: builds the prompt from the prompt files and what the browser
 * sent. `shared` are explanations that worked for other learners, given to
 * the tutor as examples to adapt (see ExplanationService.sharedFor).
 */
export async function composePrompt(p: TutorPayload, shared: readonly SharedExplanation[] = []): Promise<TutorPrompt> {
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
  if (shared.length > 0) latest.push(await sharedBlock(shared));
  latest.push(p.question);
  if (p.lesson) latest.push(await lessonTurn(p.lesson, values, p.sources, keyOf));

  return {
    instructions,
    sources: sourcesBlock(p.sources, keyOf),
    plan: p.lesson ? planBlock(p.lesson.plan, keyOf) : undefined,
    history: history(p, keyOf),
    latest,
    keys,
    steps: p.lesson?.plan.steps.length ?? 0,
  };
}

/**
 * Server only: the prompt that works out a lesson's plan from every source.
 * `outline` is the top of the shared concept tree, so the plan's concepts
 * reuse its names.
 */
export async function composePlanPrompt(p: PlanPayload, outline: readonly string[] = []): Promise<PlanPrompt> {
  const values = {
    session_title: p.session.title,
    session_kind: p.session.kind.toLowerCase(),
    mode_name: p.session.mode,
    mode_summary: p.session.modeSummary,
  };
  const [main, request] = await Promise.all([promptFile("lesson/plan"), promptFile("lesson/plan-request")]);
  if (main === null) throw new PromptFileMissing("prompts/lesson/plan.md is missing, so the tutor can't plan the lesson.");
  const keyOf = new Map(p.sources.map((s, i) => [s.id, `S${i + 1}`]));
  const earlier = p.earlier ?? [];
  const earlierKeyOf = new Map(earlier.map((s, i) => [s.id, `E${i + 1}`]));
  const earlierBlock = earlier.length
    ? sourcesBlock(earlier, earlierKeyOf, "earlier_material")
    : [{ type: "text" as const, text: "<earlier_material>\nNone: there is nothing else in the course folder.\n</earlier_material>" }];
  const tree = {
    type: "text" as const,
    text: `<concept_tree>\nThe top of the concept tree the plan's concept paths go into; reuse these names where they fit.\n${outline.length ? outline.join("\n") : "(empty so far)"}\n</concept_tree>`,
  };
  return {
    instructions: fill(main, values, "lesson/plan"),
    sources: [...earlierBlock, ...sourcesBlock(p.sources, keyOf), tree],
    request: request ? fill(request, values, "lesson/plan-request") : "Work out the plan for this lesson now.",
    effort: "high",
    keys: new Map(p.sources.map((s, i) => [`S${i + 1}`, { sourceId: s.id, count: s.pages?.length ?? 0 }])),
    earlierKeys: new Map(earlier.map((s, i) => [`E${i + 1}`, { sourceId: s.id, count: s.pages?.length ?? 0 }])),
  };
}

/** Server only: the prompt that judges the student's answers to the prerequisite questions. */
export async function composeCheckPrompt(p: CheckPayload): Promise<StructuredPrompt> {
  const values = {
    session_title: p.session.title,
    session_kind: p.session.kind.toLowerCase(),
    mode_name: p.session.mode,
    mode_summary: p.session.modeSummary,
  };
  const main = await promptFile("lesson/check");
  if (main === null) throw new PromptFileMissing("prompts/lesson/check.md is missing, so the answers can't be judged.");
  const pages = p.pages.length
    ? p.pages.map((page) => `<page title=${attr(page.title)} number="${page.number}">\n${page.text.trim()}\n</page>`).join("\n")
    : "None.";
  const questions = p.prerequisites.map((item, i) =>
    [
      `<question number="${i + 1}" concept=${attr(item.concept)}>`,
      item.question,
      `Needed for: ${item.neededFor}`,
      `<answer>\n${p.answers[i]?.trim() || "(no answer)"}\n</answer>`,
      `</question>`,
    ].join("\n"),
  );
  return {
    instructions: fill(main, values, "lesson/check"),
    sources: [{ type: "text", text: `<reference_pages>\n${pages}\n</reference_pages>` }],
    request: `${questions.join("\n")}\n\nJudge each answer now, in the same order.`,
    effort: "medium",
  };
}

/** Explanations that worked for other learners, with prompts/learning/shared.md on how to use them. */
async function sharedBlock(shared: readonly SharedExplanation[]): Promise<string> {
  const how = (await promptFile("learning/shared")) ?? "";
  const examples = shared.map((e, i) =>
    [
      `<example number="${i + 1}" style=${attr(e.style ?? "")} worked_for="${e.worked} of ${e.tried} students">`,
      `Trouble: ${e.situation}`,
      e.material ? `The slide already said: ${e.material}` : "",
      e.body.trim(),
      "</example>",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return `<shared_explanations>\n${how}\n\n${examples.join("\n")}\n</shared_explanations>`;
}

/** The plan, as the tutor reads it every lesson turn: its anchor. */
function planBlock(plan: WireLessonPlan, keyOf: ReadonlyMap<string, string>): string {
  const slide = (sourceId: string, number: number) => {
    const key = keyOf.get(sourceId);
    return key ? `${key}/${number}` : `slide ${number} of a source no longer in this chat`;
  };
  const steps = plan.steps.map((step, i) =>
    [
      `<step number="${i + 1}" slide="${slide(step.sourceId, step.number)}" title=${attr(step.title)}>`,
      `Purpose: ${step.purpose}`,
      `Builds on: ${step.connection}`,
      `Leads to: ${step.leadsTo}`,
      `Point at: ${step.pointAt}`,
      `</step>`,
    ].join("\n"),
  );
  const skipped = plan.skipped.length
    ? `\nLeft out of the route:\n${plan.skipped.map((page) => `${slide(page.sourceId, page.number)}: ${page.reason}`).join("\n")}`
    : "";
  const builds = plan.builds?.length
    ? `\nBuilds (slides that build on each other):\n${plan.builds
        .map((b) => `${slide(b.sourceId, b.first)} to ${b.last}: ${b.about}; taught ${b.taught}`)
        .join("\n")}`
    : "";
  const checked = plan.prerequisites?.length
    ? `\nWhat it builds on, checked with the student before the lesson:\n${plan.prerequisites
        .map((item) => `${item.concept}: ${item.result ? `${item.result.verdict} (${item.result.note})` : "not checked yet"}`)
        .join("\n")}`
    : "";
  return [
    "<lesson_plan>",
    `Destination: ${plan.destination}`,
    `Assumes: ${plan.assumes}`,
    `Order: ${plan.orderNote}`,
    `The whole story: ${plan.story}`,
    "",
    `The route, ${plan.steps.length} steps, in teaching order:`,
    steps.join("\n"),
    skipped,
    builds,
    checked,
    "</lesson_plan>",
  ]
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

/** What this lesson turn does: prompts/lesson/<move>.md, with where the lesson is on the plan. */
async function lessonTurn(
  lesson: WireLesson,
  values: Readonly<Record<string, string>>,
  sources: readonly WireSource[],
  keyOf: ReadonlyMap<string, string>,
): Promise<string> {
  const { plan, position, move } = lesson;
  const count = plan.steps.length;
  const at = Math.min(Math.max(position, 0), count - 1);
  const after = at + 1 < count ? plan.steps[at + 1] : null;
  const turn = {
    ...values,
    step_number: String(at + 1),
    step_count: String(count),
    step_title: plan.steps[at].title,
    next_step_number: after ? String(at + 2) : "",
    next_step_title: after ? after.title : "",
  };

  let name: string;
  let extra = "";
  switch (move) {
    case "explain":
      name = "lesson/explain";
      extra = readAloneNote(lesson.readAlone ?? []) + buildNote(plan, at, sources);
      break;
    case "finish":
      name = "lesson/finish";
      break;
    default:
      // A reply on the last step has no next step to go on to.
      name = after ? "lesson/reply" : "lesson/reply-last";
  }
  const file = await promptFile(name);
  const text = file ? fill(file, turn, name) : `The lesson is on step ${at + 1} of ${count}.`;
  return `<lesson_turn move="${move}" step="${at + 1}" of="${count}">\n${text}${extra}\n</lesson_turn>`;
}

/** For an explanation: the steps the student went through on their own before asking. */
function readAloneNote(steps: readonly number[]): string {
  if (steps.length === 0) return "";
  const list = steps.length === 1 ? `step ${steps[0]}` : `steps ${steps.slice(0, -1).join(", ")} and ${steps[steps.length - 1]}`;
  return `\n\nSince the last explanation, the student went through ${list} on their own: they read ${steps.length === 1 ? "that slide" : "those slides"} and moved on without asking. Build on them as understood.`;
}

/**
 * When step `at` teaches a slide of a build, what to tell the student: on the
 * build's first step, which slides it is, that they build on each other and
 * what they are all about, and how the lesson takes them; on its later steps,
 * where in the build this is.
 */
function buildNote(plan: WireLessonPlan, at: number, sources: readonly WireSource[]): string {
  const step = plan.steps[at];
  const inRange = (b: { first: number; last: number }, n: number) => n >= b.first && n <= b.last;
  // The plan's own record of the build; failing that (an older plan), the one marked in the sources.
  const source = sources.find((s) => s.id === step.sourceId);
  const marked = source?.builds?.find(([first, last]) => inRange({ first, last }, step.number));
  const build =
    plan.builds?.find((b) => b.sourceId === step.sourceId && inRange(b, step.number)) ??
    (marked ? { sourceId: step.sourceId, first: marked[0], last: marked[1], about: "", taught: null } : null);
  if (!build) return "";

  const unit = source?.unit ?? "slide";
  const title = source ? `“${source.title}”` : "the source";
  const about = build.about ? `all about ${build.about}` : "all about one aspect (name it)";
  const onRoute = plan.steps
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.sourceId === build.sourceId && inRange(build, s.number))
    .map(({ i }) => i);
  const k = onRoute.indexOf(at);
  if (k <= 0) {
    const how =
      onRoute.length > 1
        ? `you take it one ${unit} at a time, in ${onRoute.length} steps`
        : `you teach it at once, on ${unit} ${step.number}, where the build is complete`;
    return `\n\nThis step starts a build. Before teaching it, tell the student in a sentence that ${unit}s ${build.first} to ${build.last} of ${title} are a build: they build on each other and are ${about}. Then say that ${how}.`;
  }
  return `\n\nThis is part ${k + 1} of ${onRoute.length} of the build on ${unit}s ${build.first} to ${build.last} (${build.about || "one aspect"}). Say so in a few words, then what this ${unit} adds or changes.`;
}

function history(p: TutorPayload, keyOf: ReadonlyMap<string, string>): TutorPrompt["history"] {
  const turns: TutorPrompt["history"] = [];
  // The chat opens with the tutor's greeting, but the conversation must start with the student.
  if (p.history[0]?.role === "tutor") turns.push({ role: "student", text: "(The student opened the session.)" });
  for (const m of p.history) {
    if (m.role === "tutor") {
      // Parts of an answer are replayed with the marker that turned the viewer.
      const key = m.shows && keyOf.get(m.shows.sourceId);
      const step = m.step ? `[[STEP ${m.step}]]\n` : "";
      const head = m.shows ? (key ? `[[${key}/${m.shows.number}]]\n` : `(Showed ${m.shows.label})\n`) : "";
      turns.push({ role: "tutor", text: step + head + m.body });
    } else {
      const notes = [m.askedOn && `Asked on ${m.askedOn}`, m.pointedAt && `pointing at ${m.pointedAt}`].filter(Boolean);
      turns.push({ role: "student", text: notes.length ? `(${notes.join("; ")})\n${m.body}` : m.body });
    }
  }
  return turns;
}

function sourcesBlock(
  sources: readonly WireSource[],
  keyOf: ReadonlyMap<string, string>,
  tag = "sources",
): PromptPart[] {
  if (sources.length === 0) {
    return [
      {
        type: "text",
        text: "<sources>\nNone. The student has taken every source out of this chat, so there is nothing to answer from. Tell them to tick “Use in chat” on a source.\n</sources>",
      },
    ];
  }
  // Lines of text, with each page's picture where it goes: after the page's opening tag, before its text.
  const pieces: (string | WireImage)[] = [`<${tag}>`];
  let pictures = 0;
  for (const s of sources) {
    pieces.push(`<source key="${keyOf.get(s.id)}" title=${attr(s.title)} detail=${attr(s.detail)}>`);
    let leftOut = s.picturesLeftOut ?? 0;
    if (s.pages) {
      const unit = s.unit ?? "page";
      s.pages.forEach((text, i) => {
        const image = s.images?.[i];
        const build = s.builds?.find(([first, last]) => i + 1 >= first && i + 1 <= last);
        pieces.push(`<${unit} number="${i + 1}"${build ? ` build="${build[0]}-${build[1]}"` : ""}>`);
        if (image && pictures < MAX_PICTURES_PER_REQUEST) {
          pieces.push(image);
          pictures++;
        } else if (image) {
          leftOut++;
        }
        if (text.trim()) pieces.push(text.trim());
        pieces.push(`</${unit}>`);
      });
    } else {
      pieces.push(s.text?.trim() || "(No text could be read from this source; you only know its title.)");
    }
    if (s.truncated) pieces.push(`(${s.truncated})`);
    if (leftOut) {
      pieces.push(`(${leftOut} ${s.unit ?? "page"}s with diagrams or a layout of their own came as text only, to keep the request small; for those, work from the text and say so if it matters.)`);
    }
    pieces.push("</source>");
  }
  pieces.push(`</${tag}>`);
  return toParts(pieces);
}

/** Joins runs of lines into one text part each, so a prompt has as few parts as its pictures allow. */
function toParts(pieces: readonly (string | WireImage)[]): PromptPart[] {
  const parts: PromptPart[] = [];
  let lines: string[] = [];
  const flush = () => {
    if (lines.length) parts.push({ type: "text", text: lines.join("\n") });
    lines = [];
  };
  for (const piece of pieces) {
    if (typeof piece === "string") {
      lines.push(piece);
    } else {
      flush();
      parts.push({ type: "image", image: piece });
    }
  }
  flush();
  return parts;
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
