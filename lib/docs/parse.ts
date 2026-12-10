import "server-only";
import JSZip from "jszip";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import { sanitizeText, splitChapters, type Chapter } from "./text";

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const ACCEPTED = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
} as const;
export type FileExt = keyof typeof ACCEPTED;

export interface ParsedDocument {
  text: string;
  chapters: Chapter[];
  pages: number;
}

/** Checks the real file signature, not just the name: PDF starts with %PDF, DOCX/PPTX are ZIPs. */
export function sniffExt(bytes: Uint8Array, fileName: string): FileExt | null {
  const ext = fileName.toLowerCase().split(".").pop();
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (ext === "pdf" && isPdf) return "pdf";
  if (ext === "docx" && isZip) return "docx";
  if (ext === "pptx" && isZip) return "pptx";
  return null;
}

export async function parseDocument(bytes: Uint8Array, ext: FileExt): Promise<ParsedDocument> {
  if (ext === "pdf") {
    const pdf = await getDocumentProxy(bytes);
    const { totalPages, text } = await extractText(pdf, { mergePages: false });
    // Page markers let the AI cite "page 14" when quoting the student's document.
    const joined = text.map((t, i) => `[Page ${i + 1}]\n${t}`).join("\n\n");
    const clean = sanitizeText(joined);
    return { text: clean, chapters: splitChapters(clean), pages: totalPages };
  }
  if (ext === "docx") {
    const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    const clean = sanitizeText(value);
    return { text: clean, chapters: splitChapters(clean), pages: Math.max(1, Math.round(clean.length / 3000)) };
  }
  return parsePptx(bytes);
}

async function parsePptx(bytes: Uint8Array): Promise<ParsedDocument> {
  const zip = await JSZip.loadAsync(bytes);
  const slideFiles = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]));
  const parts: string[] = [];
  const chapters: Chapter[] = [];
  let cursor = 0;
  for (const [i, name] of slideFiles.entries()) {
    const xml = await zip.file(name)!.async("string");
    const runs = [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decodeXml(m[1]!));
    const notesName = name.replace("slides/slide", "notesSlides/notesSlide");
    const notesXml = zip.file(notesName) ? await zip.file(notesName)!.async("string") : "";
    const notes = [...notesXml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => decodeXml(m[1]!)).join(" ").trim();
    const body = sanitizeText(runs.join("\n"));
    const block = `[Slide ${i + 1}]\n${body || "(no text: image or diagram only)"}${notes ? `\nSpeaker notes: ${sanitizeText(notes)}` : ""}`;
    chapters.push({ title: `Slide ${i + 1}: ${body.split("\n")[0]?.slice(0, 80) || "untitled"}`, start: cursor, end: cursor + block.length });
    parts.push(block);
    cursor += block.length + 2;
  }
  return { text: parts.join("\n\n"), chapters, pages: slideFiles.length };
}

function decodeXml(s: string) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}
