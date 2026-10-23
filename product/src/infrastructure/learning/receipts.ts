import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Server only. A receipt for a tutor's answer: the tutor route signs what it
 * said, the browser hands the receipt back with the answer when it reports
 * the turn (see /api/learning/turn), and the server checks the two match.
 * So an explanation shared with other learners is always the model's own
 * text, never one written in the browser.
 */
export interface AnswerFacts {
  userId: string;
  sessionId: string;
  threadId: string;
  modelId: string;
  question: string;
  /** The answer's text, as the route streamed it. */
  said: string;
  /** Ids of the shared explanations the tutor was given. */
  offered: readonly string[];
  issuedAt: number;
}

/** How long a receipt can be handed back. */
const VALID_MS = 60 * 60 * 1000;

function key(): Buffer | null {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return secret ? createHmac("sha256", "vidya:answer-receipt").update(secret).digest() : null;
}

function mac(k: Buffer, f: AnswerFacts): Buffer {
  const facts = [f.userId, f.sessionId, f.threadId, f.modelId, f.question, f.said, f.offered.join(","), String(f.issuedAt)];
  return createHmac("sha256", k).update(JSON.stringify(facts)).digest();
}

/** Null when the server can't sign (no service role key): the turn just isn't recorded. */
export function signAnswer(facts: AnswerFacts): string | null {
  const k = key();
  return k && mac(k, facts).toString("base64url");
}

export function verifyAnswer(facts: AnswerFacts, receipt: string): boolean {
  const k = key();
  if (!k || Date.now() - facts.issuedAt > VALID_MS || facts.issuedAt > Date.now() + 60_000) return false;
  const given = Buffer.from(receipt, "base64url");
  const expected = mac(k, facts);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
