import { z } from "zod";

export const PROJECT_DETAILS_PROMPT_VERSION = "project_details@1";

export const PROJECT_LEVELS = ["BSc", "HND", "MSc", "MPhil", "Other"] as const;

export const ProjectDetailsSchema = z.object({
  title: z.string().nullable().describe("The project title exactly as written on the title page, in normal capitalisation; null if not found"),
  department: z
    .string()
    .nullable()
    .describe("Programme or department, e.g. 'BSc Information Technology' or 'Department of Computer Science'; null if not found"),
  level: z.enum(PROJECT_LEVELS).nullable().describe("Degree level from the title page or declaration; null if not stated"),
  abstract: z.string().nullable().describe("The abstract copied word for word, without the heading; null if the document has none"),
});
export type ProjectDetails = z.infer<typeof ProjectDetailsSchema>;

export function projectDetailsSystem() {
  return [
    "You read the front matter of a student's final-year project report (thesis, dissertation or long essay) from a Ghanaian university or polytechnic.",
    "Pull out the details printed on it so the student doesn't have to type them.",
    "",
    "Rules:",
    "- Copy, never write. Every value must come from the document text. If something isn't there, return null. Do not guess or summarise.",
    "- title: the full project title from the title page. Fix ALL-CAPS into normal title capitalisation, but keep the words exactly.",
    "- department: the programme (e.g. 'BSc Computer Science') if printed, otherwise the department or faculty name.",
    "- level: BSc for any bachelor's degree (BSc, BA, BEd, BBA, LLB...), HND for Higher National Diploma, MSc or MPhil for those degrees, Other for anything else that is stated (diploma, certificate, MA, MBA, PhD). Null if no degree is mentioned.",
    "- abstract: the text under the heading 'Abstract' (or 'Executive summary'), copied word for word. Drop the heading, page numbers and [Page N] markers, and join lines broken by the page layout. Null if there is no abstract.",
  ].join("\n");
}

/**
 * The title page and abstract sit at the front, but long front matter (declaration, dedication, acknowledgements)
 * can push the abstract back. Send the opening pages, plus the area around a late "Abstract" heading.
 */
export function frontMatter(text: string, head = 20_000, window = 8_000): string {
  const start = text.slice(0, head);
  const at = text.search(/\n\s*(abstract|executive summary)\b/i);
  if (at > head - 2_000) return `${start}\n\n[...]\n\n${text.slice(at, at + window)}`;
  return start;
}

export function projectDetailsUserMessage(fileName: string, text: string) {
  return `File name: ${fileName}\n\n<document_start>\n${frontMatter(text)}\n</document_start>\n\nReturn the project details.`;
}

/** A readable fallback title from the file name: "final_thesis-v3 (1).pdf" -> "Final thesis v3". */
export function titleFromFileName(fileName: string): string {
  const base = fileName
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/\(\d+\)/g, "")
    .replace(/[_\-.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const title = base ? base[0]!.toUpperCase() + base.slice(1) : "";
  return title.length >= 3 ? title.slice(0, 300) : "My project";
}

export function mockProjectDetails(): ProjectDetails {
  return {
    title: "A Mobile App for Tracking Flood Alerts in Kumasi",
    department: "BSc Information Technology",
    level: "BSc",
    abstract: "This project designed and tested FloodWatch Kumasi, a mobile app that sends neighbourhood-level flood alerts.",
  };
}
