import type { ConceptPath } from "@/core/learning/learning";
import type { ConceptTree } from "./ports";

/**
 * Server only. Places concepts in the shared tree and links them. Placing is
 * best effort: a concept that can't be placed is left out (null) rather than
 * failing what the learner asked for.
 */
export class ConceptService {
  constructor(private readonly tree: ConceptTree) {}

  /** Each path's concept id, in order; the same path is placed once. */
  async placeAll(paths: readonly ConceptPath[]): Promise<(string | null)[]> {
    const keyOf = (path: ConceptPath) => path.map((node) => node.name.trim().toLowerCase()).join(" › ");
    const unique = new Map<string, ConceptPath>();
    paths.forEach((path) => path.length && unique.set(keyOf(path), path));
    const placed = new Map<string, string | null>();
    await Promise.all(
      [...unique].map(async ([key, path]) => {
        placed.set(
          key,
          await this.tree.place(path).catch((error) => {
            console.warn("[learning] couldn't place a concept:", keyOf(path), error);
            return null;
          }),
        );
      }),
    );
    return paths.map((path) => (path.length ? (placed.get(keyOf(path)) ?? null) : null));
  }

  /**
   * A lesson's concepts: what each step teaches, and what the lecture builds
   * on. The lecture's concepts build on its prerequisites, which gives the
   * graph its first edges.
   */
  async placeLesson(lesson: {
    steps: readonly { concepts: readonly ConceptPath[] }[];
    prerequisites: readonly { conceptPath: ConceptPath }[];
  }): Promise<{ steps: string[][]; prerequisites: (string | null)[] }> {
    const stepPaths = lesson.steps.map((step) => step.concepts);
    const ids = await this.placeAll([...stepPaths.flat(), ...lesson.prerequisites.map((p) => p.conceptPath)]);
    let at = 0;
    const steps = stepPaths.map((paths) => {
      const placed = ids.slice(at, at + paths.length).filter((id): id is string => Boolean(id));
      at += paths.length;
      return [...new Set(placed)];
    });
    const prerequisites = ids.slice(at);

    const taught = new Set(steps.flat());
    // A prerequisite the lecture also teaches is part of it, not something it builds on.
    const needed = new Set(prerequisites.filter((id): id is string => Boolean(id) && !taught.has(id!)));
    const pairs = [...taught].flatMap((fromId) => [...needed].map((toId) => ({ fromId, toId })));
    await this.link(pairs);
    return { steps, prerequisites };
  }

  /** `from` builds on `to`: you need `to` to understand `from`. */
  async link(pairs: readonly { fromId: string; toId: string }[]): Promise<void> {
    const real = pairs.filter((p) => p.fromId !== p.toId);
    if (real.length) await this.tree.link(real, "builds-on").catch((error) => console.warn("[learning] links:", error));
  }

  outline(limit = 80): Promise<string[]> {
    return this.tree.outline(limit).catch(() => []);
  }
}
