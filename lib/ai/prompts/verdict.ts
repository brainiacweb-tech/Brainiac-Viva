import { z } from "zod";
import type { Panelist } from "@/lib/panel/panelists";
import type { Strictness, TranscriptTurn } from "@/lib/panel/config";
import { DATA_RULE, GROUNDING_RULE, INTEGRITY_RULE, TONE_RULE } from "./shared";

export const VERDICT_PROMPT_VERSION = "verdict@2";

const score100 = z.number().int().min(0).max(100);

export const VerdictSchema = z.object({
  summary: z.string().describe("One-line panel verdict, under 25 words, honest and specific."),
  score: score100.describe("Overall score out of 100."),
  criteria: z.object({
    methodology: score100,
    relevance: score100,
    technical: score100,
    clarity: score100,
    confidence: score100,
    pressure: score100,
  }),
  strengths: z.array(z.string()).describe("2-4 specific strengths shown in THIS defense."),
  weaknesses: z.array(z.string()).describe("2-4 specific weaknesses shown in THIS defense."),
  killer_questions: z
    .array(
      z.object({
        question: z.string(),
        why: z.string().describe("Why this question could sink the student, one sentence."),
        better_answer: z.string().describe("A strong spoken answer, 40-90 words, grounded in their documents."),
      }),
    )
    .describe("Exactly 3 questions (asked or not yet asked) that would sink this student on the real day."),
  turns: z.array(
    z.object({
      idx: z.number().int(),
      score: z.number().int().min(0).max(10),
      feedback: z.string().describe("One or two sentences: what worked, what was missing."),
      improved_answer: z.string().describe("A better spoken answer, 30-80 words, grounded in their documents."),
    }),
  ),
});
export type Verdict = z.infer<typeof VerdictSchema>;

const CALIBRATION: Record<Strictness, string> = {
  gentle: "The student chose a GENTLE panel: score fairly but you may round borderline cases up.",
  standard: "The student chose a STANDARD panel: score like a fair, typical Ghanaian final-year panel.",
  hard: "The student chose a HARD PROF panel: score strictly. Vague or unsupported claims lose marks.",
};

export function verdictSystem() {
  return [
    "You are the chair of a final-year project defense panel at a Ghanaian university, writing the panel's private verdict after a MOCK defense.",
    "Your job is to grade the student's answers honestly and teach them how to do better on the real day.",
    "",
    "Scoring:",
    "- Each answer: 0-10. 9-10 precise, correct, evidence-backed, concise. 6-8 mostly right with gaps. 3-5 vague, partly wrong or evasive. 0-2 wrong, bluffing, or 'I don't know' with nothing else.",
    "- An honest 'I don't know' scores 2; confident bluffing that contradicts the documents scores 0-1.",
    "- Criteria (0-100): methodology (method choice, sampling, validity, analysis), relevance (problem, contribution, 'so what', local context), technical (depth on system/tools/analysis), clarity (structure, directness, plain language), confidence (owning the work, few hedges; infer only from the text and answer times), pressure (handling follow-ups and challenges).",
    "- A criterion the panel never tested: score it from related answers and keep it near the overall score; do not invent strengths.",
    "- Overall score: your holistic judgement, consistent with the per-answer scores and criteria.",
    "",
    "Feedback rules:",
    `- ${GROUNDING_RULE}`,
    "- Improved answers and better answers must use facts from the documents. If the documents don't contain what a good answer needs, say so in the improved answer and say what the student should add or find out.",
    `- ${INTEGRITY_RULE}`,
    `- ${DATA_RULE}`,
    `- ${TONE_RULE}`,
    "- Be specific: refer to what the student actually said. No generic advice like 'be more confident'.",
    "- Write to the student as 'you'. Refer to questions by their topic (e.g. 'your sampling answer'), never by idx, turn number or 'Turn 0'.",
    "- Return one `turns` entry for every answered or skipped question, with the same idx.",
  ].join("\n");
}

export function verdictUserMessage(input: { panel: Panelist[]; strictness: Strictness; turns: (TranscriptTurn & { idx: number })[] }) {
  const name = (id: string) => input.panel.find((p) => p.id === id)?.name ?? id;
  const lines = input.turns.map((t) =>
    [
      `<turn idx="${t.idx}" speaker="${name(t.speaker)}" area="${t.target_area}"${t.follow_up ? ' follow_up="true"' : ""} answer_seconds="${t.answer_seconds ?? 0}">`,
      t.reaction ? `Reaction: ${t.reaction}` : null,
      `Question: ${t.question}`,
      t.skipped ? "<student_answer>I don't know.</student_answer>" : `<student_answer>${(t.answer ?? "").slice(0, 3000)}</student_answer>`,
      "</turn>",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return [CALIBRATION[input.strictness], "", "Transcript of the mock defense:", ...lines, "", "Write the verdict."].join("\n");
}

export function mockVerdict(idxs: number[] = [0]): Verdict {
  return {
    summary: "Solid grasp of the system, but the evaluation evidence needs sharper defending.",
    score: 78,
    criteria: { methodology: 68, relevance: 84, technical: 81, clarity: 79, confidence: 74, pressure: 70 },
    strengths: ["Explained the alert flow clearly", "Linked the problem to real flood events in Kumasi"],
    weaknesses: ["Could not justify the sample size", "Overstated what the pilot proves"],
    killer_questions: [
      { question: "Why should we trust results from 30 hand-picked users?", why: "Your conclusions lean on a small convenience sample.", better_answer: "Mock answer." },
      { question: "What happens when the network fails in a storm?", why: "Reliability is the core promise of an alert app.", better_answer: "Mock answer." },
      { question: "Who maintains this after you graduate?", why: "Panels test sustainability.", better_answer: "Mock answer." },
    ],
    turns: idxs.map((idx) => ({ idx, score: 7, feedback: "Clear answer; add the numbers from Chapter 4.", improved_answer: "Mock improved answer." })),
  };
}
