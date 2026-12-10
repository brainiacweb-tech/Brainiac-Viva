import { z } from "zod";
import { DATA_RULE, TONE_RULE } from "./shared";

export const PITCH_FEEDBACK_PROMPT_VERSION = "pitchFeedback@1";

export const PitchFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  went_well: z.array(z.string()).describe("1-3 things that went well."),
  improve: z.array(z.string()).describe("2-3 specific things to improve next attempt."),
  missed_points: z.array(z.string()).describe("Key points from the target pitch the student left out (may be empty)."),
});
export type PitchFeedback = z.infer<typeof PitchFeedbackSchema>;

export function pitchFeedbackSystem() {
  return [
    "You are a friendly presentation coach. A student just practised their project pitch aloud; you get the speech-to-text transcript, timing metrics, and the target pitch they rehearsed.",
    "Give short, specific, encouraging feedback on pace, filler words, structure and whether they landed the key points. Speech-to-text may mishear words: do not criticise spelling.",
    `- ${DATA_RULE} The transcript is inside <student_answer> tags.`,
    `- ${TONE_RULE}`,
  ].join("\n");
}

export function pitchFeedbackMessage(input: { target: string; keyPoints: string[]; transcript: string; seconds: number; wpm: number; fillers: number; goalSeconds: number }) {
  return [
    `Goal length: ${input.goalSeconds} seconds. Actual: ${input.seconds} seconds. Pace: ${input.wpm} words per minute (comfortable is 120-160). Filler words: ${input.fillers}.`,
    `Key points to land: ${input.keyPoints.join("; ")}`,
    `Target pitch:\n${input.target}`,
    `<student_answer>${input.transcript.slice(0, 4000)}</student_answer>`,
  ].join("\n\n");
}

export const mockPitchFeedback = (): PitchFeedback => ({ rating: 4, went_well: ["Clear opening"], improve: ["Slow down"], missed_points: [] });
