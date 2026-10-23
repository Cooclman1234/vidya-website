import { CheckRecordService } from "@/application/learning/CheckRecordService";
import { ConceptService } from "@/application/learning/ConceptService";
import { ExplanationService } from "@/application/learning/ExplanationService";
import { serviceSupabase } from "../auth/server";
import { ClaudeTurnJudge } from "./ClaudeTurnJudge";
import { SupabaseConceptTree, SupabaseLearningStore } from "./SupabaseLearningStore";

/** Server only: what the API routes record learner data with. */
export interface LearningServices {
  concepts: ConceptService;
  explanations: ExplanationService;
  checks: CheckRecordService;
}

let services: LearningServices | null | undefined;

/**
 * The composition root for learner data on the server. Null when the service
 * role key isn't set: then the tutor works as before, and nothing is recorded.
 */
export function learning(): LearningServices | null {
  if (services !== undefined) return services;
  try {
    const db = serviceSupabase();
    const store = new SupabaseLearningStore(db);
    const concepts = new ConceptService(new SupabaseConceptTree(db));
    services = {
      concepts,
      explanations: new ExplanationService(store, concepts, new ClaudeTurnJudge()),
      checks: new CheckRecordService(store),
    };
  } catch (error) {
    console.warn("[learning] not recording learner data:", error instanceof Error ? error.message : error);
    services = null;
  }
  return services;
}
