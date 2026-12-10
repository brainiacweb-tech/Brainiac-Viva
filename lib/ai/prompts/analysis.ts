import { z } from "zod";
import { DATA_RULE, DISCIPLINES, GROUNDING_RULE, INTEGRITY_RULE } from "./shared";

export const ANALYSIS_PROMPT_VERSION = "analysis@1";

export const AnalysisSchema = z.object({
  discipline: z.enum(DISCIPLINES),
  summary: z.array(z.string()).describe("Exactly 5 short lines summarising the project"),
  research_problem: z.string(),
  objectives: z.array(z.string()),
  methodology: z.string(),
  key_findings: z.array(z.string()).describe("Key findings, or the main system features for a system build"),
  weaknesses: z.array(
    z.object({
      issue: z.string(),
      chapter: z.string().describe("Chapter or page where it shows, e.g. 'Chapter 3, p. 41'"),
      severity: z.enum(["high", "medium", "low"]),
      suggestion: z.string().describe("What to fix or prepare, without writing the text for them"),
    }),
  ),
  key_terms: z.array(z.string()),
  missing: z.array(z.string()).describe("Things a panel will expect that the documents do not contain"),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

export function analysisSystem() {
  return [
    "You are a senior external examiner at a Ghanaian university preparing a briefing on a final-year project before its defense (viva).",
    "Read the student's documents and produce a structured analysis that panel engines and a coaching tool will use.",
    "",
    "Rules:",
    `- ${GROUNDING_RULE}`,
    `- ${INTEGRITY_RULE}`,
    `- ${DATA_RULE}`,
    "- Detect the discipline from the content (a system build, a quantitative survey, qualitative interviews, engineering design, a health study, a business study...).",
    "- summary: exactly 5 lines, each under 25 words.",
    "- weaknesses: the issues a sharp panel would attack, ordered by severity. Cite the chapter and page if visible ([Page N] markers).",
    "- missing: what is absent but expected (e.g. 'No reliability test for the questionnaire', 'No user testing results').",
    "",
    "Example weakness: {\"issue\": \"Sample size of 40 is not justified\", \"chapter\": \"Chapter 3, p. 22\", \"severity\": \"high\", \"suggestion\": \"Be ready to explain how 40 was chosen, or cite a sample size formula you actually used.\"}",
  ].join("\n");
}

export const analysisUserMessage = "Analyse the project documents above and return the structured briefing.";

export function mockAnalysis(): Analysis {
  return {
    discipline: "system_build",
    summary: [
      "A mobile app that sends flood alerts to residents of Kumasi.",
      "It combines rainfall data with community reports.",
      "Built with Flutter and Firebase; alerts by push and SMS.",
      "Tested with 30 residents in two flood-prone suburbs.",
      "Most users found alerts timely; SMS reached feature phones.",
    ],
    research_problem: "Residents of flood-prone Kumasi suburbs receive late or no warnings before floods.",
    objectives: ["Design a flood alert app", "Integrate rainfall data and community reports", "Evaluate timeliness with residents"],
    methodology: "Design science approach: requirements from interviews, prototype build, evaluation survey with 30 users.",
    key_findings: ["Push alerts arrived within 2 minutes", "SMS fallback reached feature phone users", "Users trusted community reports less than official data"],
    weaknesses: [
      { issue: "Sample of 30 users is not justified", chapter: "Chapter 3", severity: "high", suggestion: "Explain how and why 30 participants were chosen." },
      { issue: "No security analysis of community reports", chapter: "Chapter 4", severity: "medium", suggestion: "Prepare to discuss how false reports are prevented." },
    ],
    key_terms: ["Design science", "Push notification", "Geofencing", "False positive"],
    missing: ["Accuracy of the rainfall threshold is not measured"],
  };
}
