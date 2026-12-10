import "server-only";
import { callStructured, MODELS, textBlock } from "@/lib/ai/client";
import { mockVerdict, VerdictSchema, verdictSystem, verdictUserMessage, type Verdict } from "@/lib/ai/prompts/verdict";
import type { Strictness, TranscriptTurn } from "@/lib/panel/config";
import type { Panelist } from "@/lib/panel/panelists";
import { clamp, gradeFor } from "@/lib/scoring";

export interface VerdictInput {
  context: string;
  panel: Panelist[];
  strictness: Strictness;
  turns: (TranscriptTurn & { idx: number })[];
  userId: string | null;
  sessionId: string | null;
}

/** Opus grades the whole transcript in one structured call. */
export async function generateVerdict(input: VerdictInput): Promise<Verdict & { grade: string }> {
  const answered = input.turns.filter((t) => t.skipped || t.answer?.trim());
  const res = await callStructured({
    kind: "verdict",
    model: MODELS.deep,
    system: [textBlock(verdictSystem()), textBlock(input.context, true)],
    messages: [{ role: "user", content: verdictUserMessage({ panel: input.panel, strictness: input.strictness, turns: answered }) }],
    schema: VerdictSchema,
    maxTokens: 20000,
    effort: "medium",
    userId: input.userId,
    sessionId: input.sessionId,
    mock: () => mockVerdict(answered.map((t) => t.idx)),
  });
  const v = res.data;
  const valid = new Set(answered.map((t) => t.idx));
  const score = clamp(v.score);
  return { ...v, score, grade: gradeFor(score), turns: v.turns.filter((t) => valid.has(t.idx)), killer_questions: v.killer_questions.slice(0, 3) };
}
