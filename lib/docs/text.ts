// Pure text helpers (no Node-only deps) so they can be unit-tested.

export interface Chapter {
  title: string;
  start: number;
  end: number;
}

const NUMBER_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten";
const CHAPTER_RE = new RegExp(`^[ \\t]*(chapter[ \\t]+(?:\\d{1,2}|${NUMBER_WORDS}|[ivx]{1,4})\\b[^\\n]*)$`, "gim");
const SECTION_RE =
  /^[ \t]*((?:\d{1,2}\.0[ \t]+)?(?:abstract|introduction|background of (?:the )?study|literature review|review of (?:related )?literature|research methodology|methodology|methods|system (?:analysis|design|implementation)|results|findings|discussion|summary,? conclusions?(?: and recommendations)?|conclusions?(?: and recommendations)?|recommendations|references))[ \t]*$/gim;

/** Remove scripts, markup and control characters from extracted text; normalise whitespace. */
export function sanitizeText(input: string): string {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/?[a-z][^>]*>/gi, " ")
    .replace(/javascript:/gi, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Split a thesis into chapters by "CHAPTER ONE"/"Chapter 2" headings, falling back to common section titles. */
export function splitChapters(text: string): Chapter[] {
  const find = (re: RegExp) => {
    const hits: { title: string; start: number }[] = [];
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      const title = m[1]!.trim().replace(/\s+/g, " ").slice(0, 120);
      // "Chapter 3" listed in a table of contents is followed by dots or a page number; skip those.
      if (/\.{3,}|\s\d{1,3}\s*$/.test(title)) continue;
      hits.push({ title, start: m.index + m[0].indexOf(m[1]!) });
    }
    return hits;
  };
  let hits = find(CHAPTER_RE);
  if (hits.length < 2) hits = find(SECTION_RE);
  if (hits.length === 0) return text.trim() ? [{ title: "Full document", start: 0, end: text.length }] : [];

  // Merge a heading immediately followed by its title line ("CHAPTER THREE\nMETHODOLOGY").
  const chapters: Chapter[] = hits.map((h, i) => {
    const end = i + 1 < hits.length ? hits[i + 1]!.start : text.length;
    let title = h.title;
    if (/^chapter\s+\S+$/i.test(title)) {
      const nextLine = text.slice(h.start + h.title.length, h.start + h.title.length + 160).split("\n").find((l) => l.trim());
      if (nextLine && nextLine.trim().length < 90) title = `${title}: ${nextLine.trim()}`;
    }
    return { title, start: h.start, end };
  });
  if (chapters[0] && chapters[0].start > 400) chapters.unshift({ title: "Front matter", start: 0, end: chapters[0].start });
  return chapters;
}

/** Rough token estimate (about 4 characters per token for English prose). */
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

/** Rank chapters by word overlap with a query; used to pick excerpts for very long documents. */
export function rankChapters(text: string, chapters: Chapter[], query: string): Chapter[] {
  const words = new Set(query.toLowerCase().match(/[a-z]{4,}/g) ?? []);
  if (words.size === 0) return chapters;
  const score = (c: Chapter) => {
    const body = text.slice(c.start, c.end).toLowerCase();
    let s = 0;
    for (const w of words) if (body.includes(w)) s += 1;
    return s / Math.log(2 + (c.end - c.start) / 2000);
  };
  return [...chapters].sort((a, b) => score(b) - score(a));
}
