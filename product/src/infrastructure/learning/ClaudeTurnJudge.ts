import type { TurnJudge, TurnJudgement, TurnToJudge } from "@/application/learning/ports";
import type { StructuredPrompt } from "../tutor/prompt/composePrompt";
import { fill, promptFile } from "../tutor/prompt/promptFiles";
import { availableModels, tutorProviders } from "../tutor/providers";
import { JUDGE_SCHEMA, readJudgement } from "./judgeSchema";

/** The judge runs on the quickest model there is: it describes, it doesn't teach. */
const JUDGE_MODEL = "claude-haiku-5-5";
const MAX_CHARS = 12_000;

/**
 * Server only. Judges a tutor's turn with a model, in a fixed JSON shape
 * (prompts/learning/judge.md): whether it explained something, what and
 * how, and how the explanation before it landed.
 */
export class ClaudeTurnJudge implements TurnJudge {
  async judge(turn: TurnToJudge): Promise<TurnJudgement> {
    const models = availableModels();
    const model = models.find((m) => m.id === JUDGE_MODEL) ?? models[0];
    if (!model) throw new Error("No model is available to judge the turn.");
    const main = await promptFile("learning/judge");
    if (main === null) throw new Error("prompts/learning/judge.md is missing.");

    const prompt: StructuredPrompt = {
      instructions: fill(main, { session_title: turn.sessionTitle }, "learning/judge"),
      sources: [{ type: "text", text: material(turn) }],
      request: "Judge this turn now.",
      effort: "medium",
    };

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000);
    try {
      for await (const event of tutorProviders[model.provider].plan(model, prompt, JUDGE_SCHEMA, controller.signal)) {
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "result") {
          return readJudgement(event.text, {
            hadPrevious: Boolean(turn.previous),
            wentBack: turn.wentBack,
            offered: turn.offered.length,
          });
        }
      }
      throw new Error("The judge stopped without an answer.");
    } finally {
      clearTimeout(timer);
    }
  }
}

function material(turn: TurnToJudge): string {
  const cut = (text: string) => (text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS)} …` : text);
  const blocks = [
    `<concept_tree>\n${turn.outline.length ? turn.outline.join("\n") : "(empty so far)"}\n</concept_tree>`,
  ];
  if (turn.previous) {
    blocks.push(
      `<previous_explanation concepts="${turn.previous.concepts.join("; ")}" situation="${turn.previous.situation}">\n${cut(turn.previous.body)}\n</previous_explanation>`,
    );
  }
  if (turn.offered.length) {
    blocks.push(
      `<shared_examples>\n${turn.offered
        .map((e, i) => `<example number="${i + 1}" situation="${e.situation}">\n${cut(e.body)}\n</example>`)
        .join("\n")}\n</shared_examples>`,
    );
  }
  if (turn.page) blocks.push(`<open_page label="${turn.page.label}">\n${cut(turn.page.text)}\n</open_page>`);
  blocks.push(`<student_message>\n${cut(turn.question)}\n</student_message>`);
  blocks.push(`<tutor_answer>\n${cut(turn.answer)}\n</tutor_answer>`);
  if (turn.wentBack) blocks.push("<went_back>The tutor went back to an earlier slide in this answer.</went_back>");
  return blocks.join("\n\n");
}
