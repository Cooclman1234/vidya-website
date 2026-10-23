import { describeLocation } from "@/core/chat/SourceFocus";
import type { PrerequisiteResult } from "@/core/lesson/LessonPlan";
import { TutorError, type LessonPlanDraft, type Tutor, type TutorAnswer, type TutorModel, type TutorRequest } from "@/core/chat/Tutor";

/**
 * Stands in for the Claude tutor when there is no API to call (tests, demos). It says plainly that
 * it is not connected, and names the sources a real answer would come from, so
 * the chat can be built and used end to end without pretending to teach.
 */
export class OfflineTutor implements Tutor {
  readonly name = "Tutor";

  constructor(private readonly delayMs = 450) {}

  async models(): Promise<readonly TutorModel[]> {
    return [{ id: "offline", label: "Offline tutor", description: "Doesn’t answer; names the sources it would use.", available: true }];
  }

  async respond(request: TutorRequest): Promise<TutorAnswer> {
    return { parts: [{ text: await this.answer(request), shows: null }], receipt: null };
  }

  async plan(): Promise<LessonPlanDraft> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    throw new TutorError("The tutor isn’t connected yet, so it can’t plan the lesson.");
  }

  async checkAnswer(): Promise<PrerequisiteResult> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    throw new TutorError("The tutor isn’t connected yet, so it can’t check the answers.");
  }

  private async answer({ sources, focus }: TutorRequest): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, this.delayMs));

    if (sources.length === 0) {
      return "No sources are in context, so there is nothing for me to answer from. Tick at least one source on the left.";
    }

    const names = sources.map((s) => `“${s.title}”`).join(", ");
    const answer = `The tutor isn’t connected yet, so I can’t answer this. Once it is, the answer will come from ${names} — and only from those.`;

    const open = focus && sources.find((s) => s.id === focus.sourceId);
    if (!open) return answer;
    const where = focus.location
      ? `${describeLocation(focus.location).toLowerCase()} of “${open.title}”`
      : `“${open.title}”`;
    const read = focus.text ? ` (${focus.text.split(/\s+/).filter(Boolean).length} words of text on it)` : "";
    return `${answer}\n\nYou have ${where} open${read}, so that is where it would start.`;
  }
}
