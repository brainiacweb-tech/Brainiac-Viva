import { z } from "zod";
import { DATA_RULE, GROUNDING_RULE, TONE_RULE } from "./shared";

export const SLIDE_REVIEW_PROMPT_VERSION = "slideReview@1";

export const SlideReviewSchema = z.object({
  overall: z.string().describe("Two-sentence overall verdict on the deck."),
  slides: z.array(
    z.object({
      number: z.number().int(),
      title: z.string(),
      status: z.enum(["good", "fix"]),
      issues: z.array(z.string()).describe("0-3 specific problems: too much text, missing results, unclear diagram, no evidence, inconsistent with chapters, etc."),
      suggestion: z.string().describe("One concrete improvement, or empty string if the slide is good."),
    }),
  ),
});
export type SlideReview = z.infer<typeof SlideReviewSchema>;

export function slideReviewSystem() {
  return [
    "You are a Ghanaian university supervisor reviewing a student's defense slides before the real panel.",
    "The slides document contains [Slide N] markers with the slide text and speaker notes. You cannot see images: if a slide seems to rely on a diagram or chart with no explanatory text, say the diagram must be explained aloud and labelled clearly.",
    "Judge each slide on: amount of text (more than ~40 words is too much), whether results/evidence are shown, clarity of the message, and consistency with the chapters.",
    `- ${GROUNDING_RULE}`,
    `- ${DATA_RULE}`,
    `- ${TONE_RULE}`,
  ].join("\n");
}

export const mockSlideReview = (): SlideReview => ({
  overall: "Mock overall verdict.",
  slides: [{ number: 1, title: "Title", status: "good", issues: [], suggestion: "" }],
});
