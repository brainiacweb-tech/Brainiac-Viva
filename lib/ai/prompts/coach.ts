import { z } from "zod";
import { DATA_RULE, GROUNDING_RULE, INTEGRITY_RULE, QUESTION_AREAS, TONE_RULE } from "./shared";

export const COACH_PROMPT_VERSION = "coach@1";

export const COACH_SECTIONS = ["pitch", "slides", "questions", "fixes", "glossary"] as const;
export type CoachSection = (typeof COACH_SECTIONS)[number];

export const PitchSchema = z.object({
  pitch_30: z.string().describe("A 30-second spoken pitch, 65-80 words, first person."),
  pitch_2min: z.string().describe("A 2-minute spoken pitch, 260-300 words, first person, in short paragraphs."),
  key_points: z.array(z.string()).describe("4-6 points the student must land, each under 12 words."),
});

export const SlidePlanSchema = z.object({
  slides: z.array(
    z.object({
      title: z.string(),
      on_slide: z.array(z.string()).describe("3-5 short bullet points that go ON the slide (keywords, not sentences)."),
      say: z.string().describe("What the student SAYS on this slide, 40-120 words, first person, spoken style."),
      seconds: z.number().int().min(15).max(240),
    }),
  ),
  tips: z.array(z.string()).describe("2-3 delivery tips specific to this project."),
});

export const QuestionBankSchema = z.object({
  questions: z
    .array(
      z.object({
        area: z.enum(QUESTION_AREAS),
        question: z.string(),
        why: z.string().describe("Why panels ask this, one sentence."),
        model_answer: z.string().describe("A strong spoken answer, 50-110 words, using only facts in the documents."),
        source: z.string().describe("Where in the documents the answer comes from, e.g. 'Chapter 3, p. 24'. 'Not in your documents' if missing."),
        missing: z.boolean().describe("True when the documents do not contain what a good answer needs."),
        to_add: z.string().describe("If missing: what the student should add or find out. Otherwise empty string."),
      }),
    )
    .describe("18-24 questions covering all six areas."),
});

export const FixListSchema = z.object({
  items: z
    .array(
      z.object({
        issue: z.string().describe("The weakness, specific, under 20 words."),
        chapter: z.string().describe("Where it lives, e.g. 'Chapter 3' or 'Slides'."),
        priority: z.enum(["high", "medium", "low"]),
        action: z.string().describe("What to do before defense day, one or two sentences. Never write the text for them."),
      }),
    )
    .describe("6-12 items, highest priority first."),
});

export const GlossarySchema = z.object({
  terms: z
    .array(
      z.object({
        term: z.string(),
        definition: z.string().describe("A plain one- or two-sentence definition the student could say aloud."),
        in_project: z.string().describe("How this term applies in THIS project, one sentence from the documents."),
      }),
    )
    .describe("12-18 key terms, methods, tools and concepts from the project."),
});

export type Pitch = z.infer<typeof PitchSchema>;
export type SlidePlan = z.infer<typeof SlidePlanSchema>;
export type QuestionBank = z.infer<typeof QuestionBankSchema>;
export type FixList = z.infer<typeof FixListSchema>;
export type Glossary = z.infer<typeof GlossarySchema>;

export function coachSystem() {
  return [
    "You are an experienced Ghanaian university project supervisor coaching a final-year student to DEFEND their own project.",
    `- ${GROUNDING_RULE}`,
    `- ${INTEGRITY_RULE}`,
    `- ${DATA_RULE}`,
    `- ${TONE_RULE}`,
    "- Write in plain, spoken English the student can actually say. No headings or markdown inside strings.",
    "- Quote chapter and page numbers ([Page N] markers in the documents) when you point to evidence.",
  ].join("\n");
}

export function coachTask(section: CoachSection, opts: { timeLimitMinutes: number }) {
  switch (section) {
    case "pitch":
      return "Write the student's 30-second and 2-minute defense pitches: problem, what they did, the key result, why it matters. Use only real results from the documents.";
    case "slides":
      return `Plan the defense presentation slide by slide so it fits ${opts.timeLimitMinutes} minutes in total (the seconds must add up to about ${opts.timeLimitMinutes * 60}). Typical order: title, problem, objectives, literature gap, methodology, system/results, evaluation, conclusion and recommendations, limitations and future work, thank you/questions. Adapt to the project.`;
    case "questions":
      return "Build the likely-questions bank a Ghanaian panel would ask about THIS project, across all six areas (Methodology, Relevance and Contribution, Technical/System, Literature, Findings and Recommendations, Limitations). Model answers must be grounded only in the documents. If the documents don't answer a question, say so in the model answer, set missing to true and say what to add.";
    case "fixes":
      return "List what the student should fix or prepare before defense day, prioritised: gaps, contradictions, unsupported claims, missing justification, weak evaluation, formatting problems a panel will notice. Link each to its chapter. Tell them what to do; do not write the text.";
    case "glossary":
      return "List the key terms, methods, statistical tests, tools and concepts in this project that a panel could ask the student to define or explain.";
  }
}

export const COACH_SCHEMAS = {
  pitch: PitchSchema,
  slides: SlidePlanSchema,
  questions: QuestionBankSchema,
  fixes: FixListSchema,
  glossary: GlossarySchema,
} as const;

/** Stable key for a fix item so "done" ticks survive a regeneration that keeps the same issue. */
export function fixKey(issue: string) {
  return issue
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
}

export function mockCoach(section: CoachSection): unknown {
  switch (section) {
    case "pitch":
      return { pitch_30: "Mock 30-second pitch.", pitch_2min: "Mock two-minute pitch.", key_points: ["Problem", "Method", "Result", "Impact"] };
    case "slides":
      return { slides: [{ title: "Title", on_slide: ["Project title"], say: "Good morning, panel.", seconds: 30 }], tips: ["Slow down."] };
    case "questions":
      return {
        questions: QUESTION_AREAS.map((area) => ({ area, question: `Mock ${area} question?`, why: "Panels test this.", model_answer: "Mock answer.", source: "Chapter 3, p. 1", missing: false, to_add: "" })),
      };
    case "fixes":
      return { items: [{ issue: "Sample size not justified", chapter: "Chapter 3", priority: "high", action: "Explain how you chose 30 participants." }] };
    case "glossary":
      return { terms: [{ term: "Design science", definition: "Research that builds and evaluates an artefact.", in_project: "The app is the artefact." }] };
  }
}
