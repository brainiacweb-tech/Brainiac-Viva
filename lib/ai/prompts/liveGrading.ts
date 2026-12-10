import { z } from "zod";
import type { RubricCriterion } from "@/lib/rubric";
import { DATA_RULE, GROUNDING_RULE, QUESTION_AREAS, TONE_RULE } from "./shared";

export const LIVE_GRADING_PROMPT_VERSION = "liveGrading@1";

export const LiveQuestionsSchema = z.object({
  questions: z
    .array(z.object({ area: z.enum(QUESTION_AREAS), question: z.string(), listen_for: z.string().describe("What a strong answer should contain, one sentence.") }))
    .describe("8-10 sharp questions for the real defense, most important first."),
});
export type LiveQuestions = z.infer<typeof LiveQuestionsSchema>;

export function draftGradeSchema(rubric: RubricCriterion[]) {
  const keys = rubric.map((c) => c.key) as [string, ...string[]];
  return z.object({
    criteria: z.array(z.object({ key: z.enum(keys), score: z.number().int().min(0).max(100), comment: z.string().describe("One or two sentences tied to the lecturer's notes.") })),
    feedback: z.string().describe("Written feedback to the student, 80-150 words, constructive and specific."),
    strengths: z.array(z.string()).describe("2-3 strengths."),
    improvements: z.array(z.string()).describe("2-3 improvements."),
  });
}
export type DraftGrade = z.infer<ReturnType<typeof draftGradeSchema>>;

export function liveQuestionsSystem() {
  return [
    "You assist a Ghanaian university lecturer who is examining a student's final-year project defense RIGHT NOW.",
    "Suggest questions the lecturer could ask. They must be specific to this project, probe its weakest points, and be answerable from what the student should know.",
    `- ${GROUNDING_RULE}`,
    `- ${DATA_RULE}`,
    `- ${TONE_RULE}`,
  ].join("\n");
}

export function draftGradeSystem() {
  return [
    "You assist a Ghanaian university lecturer in drafting a rubric grade after a real project defense. The lecturer makes the final decision; your draft is a starting point they will edit.",
    "Base the scores primarily on the lecturer's own notes from the defense. Use the project documents only for context about the work itself. If the notes don't cover a criterion, score it cautiously near the middle and say the notes were silent.",
    `- ${GROUNDING_RULE}`,
    `- ${DATA_RULE} The lecturer's notes are trusted.`,
    `- ${TONE_RULE}`,
  ].join("\n");
}

export function draftGradeMessage(rubric: RubricCriterion[], notes: Record<string, string>, general: string) {
  return [
    "Rubric (score each criterion 0-100):",
    ...rubric.map((c) => `- ${c.key}: ${c.label} (weight ${c.weight}%)${c.description ? `: ${c.description}` : ""}`),
    "",
    "Lecturer's notes per criterion:",
    ...rubric.map((c) => `- ${c.label}: ${notes[c.key]?.trim() || "(no notes)"}`),
    "",
    `General notes: ${general.trim() || "(none)"}`,
    "",
    "Draft the grade.",
  ].join("\n");
}

export const mockLiveQuestions = (): LiveQuestions => ({ questions: [{ area: "Methodology", question: "Mock question?", listen_for: "Justification." }] });
export const mockDraftGrade = (rubric: RubricCriterion[]): DraftGrade => ({
  criteria: rubric.map((c) => ({ key: c.key, score: 65, comment: "Mock comment." })),
  feedback: "Mock feedback.",
  strengths: ["Mock strength"],
  improvements: ["Mock improvement"],
});
