import "server-only";
import type { Analysis } from "@/lib/ai/prompts/analysis";
import { estimateTokens, rankChapters, type Chapter } from "@/lib/docs/text";

export interface ContextProject {
  title: string;
  department: string | null;
  level: string | null;
  abstract: string | null;
  analysis: Analysis | null;
}
export interface ContextDocument {
  kind: "chapters" | "slides" | "other";
  file_name: string;
  parsed_text: string | null;
  chapters: Chapter[] | null;
}

/** Above this the full text is not sent; we send the chapter index plus the most relevant chapters. */
export const FULL_TEXT_TOKEN_LIMIT = 150_000;

/**
 * The project context block: stable across a session so it can be prompt-cached.
 * `focus` only matters for very long documents, where it picks which chapters to include.
 */
export function buildProjectContext(project: ContextProject, docs: ContextDocument[], focus = ""): string {
  const head = [
    "<project>",
    `Title: ${project.title}`,
    project.level ? `Level: ${project.level}` : null,
    project.department ? `Department/programme: ${project.department}` : null,
    project.abstract ? `Abstract (from the student):\n${project.abstract}` : null,
    "</project>",
  ]
    .filter(Boolean)
    .join("\n");

  const analysis = project.analysis ? `<analysis>\n${JSON.stringify(project.analysis)}\n</analysis>` : "";

  const usable = docs.filter((d) => d.parsed_text);
  const total = usable.reduce((n, d) => n + estimateTokens(d.parsed_text!), 0);
  const budgetChars = FULL_TEXT_TOKEN_LIMIT * 4;

  const docBlocks = usable.map((d) => {
    const text = d.parsed_text!;
    if (total <= FULL_TEXT_TOKEN_LIMIT) return wrap(d, text);
    // Long thesis: index of every chapter + the most relevant chapters, proportional to this doc's share.
    const share = Math.floor(budgetChars * (text.length / (total * 4)));
    const chapters = d.chapters?.length ? d.chapters : [{ title: "Full document", start: 0, end: text.length }];
    const index = chapters.map((c, i) => `${i + 1}. ${c.title}`).join("\n");
    let used = 0;
    const picked: string[] = [];
    for (const c of rankChapters(text, chapters, focus || (project.analysis?.methodology ?? ""))) {
      const body = text.slice(c.start, c.end);
      if (used + body.length > share) continue;
      picked.push(body);
      used += body.length;
    }
    return wrap(d, `Chapter index:\n${index}\n\nIncluded chapters (others omitted for length):\n\n${picked.join("\n\n")}`);
  });

  return [
    head,
    analysis,
    usable.length ? `<project_documents>\n${docBlocks.join("\n\n")}\n</project_documents>` : "<project_documents>(no documents uploaded yet)</project_documents>",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function wrap(d: ContextDocument, body: string) {
  return `<document kind="${d.kind}" name="${d.file_name.replace(/"/g, "'")}">\n${body}\n</document>`;
}
