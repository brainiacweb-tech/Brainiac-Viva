"use client";
import { registerDocument } from "@/app/(app)/project/actions";
import { createClient } from "@/lib/supabase/client";

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const FILE_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/** Checks type and size before anything is created or uploaded. Returns an error message, or null if fine. */
export function checkFile(file: File, allowed: string[] = Object.keys(FILE_TYPES)): string | null {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (!allowed.includes(ext)) {
    return allowed.includes("pptx") ? "Use a PDF, Word (.docx) or PowerPoint (.pptx) file." : "Use a PDF or Word (.docx) file.";
  }
  if (file.size > MAX_FILE_BYTES) return "That file is over 25 MB. Compress images or split it, then try again.";
  return null;
}

export type UploadResult = { ok: true; pages: number; chapters: number } | { ok: false; error: string };

/** Uploads straight to private storage under the project, then has the server read and register it. */
export async function uploadToProject(
  projectId: string,
  file: File,
  kind: "chapters" | "slides" | "other",
  onParsing?: () => void,
): Promise<UploadResult> {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  const path = `${projectId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await createClient().storage.from("documents").upload(path, file, { contentType: FILE_TYPES[ext], upsert: false });
  if (error) return { ok: false, error: "Upload failed. Check your connection and try again." };
  onParsing?.();
  const res = await registerDocument({ projectId, storagePath: path, fileName: file.name.slice(0, 200), kind: ext === "pptx" ? "slides" : kind });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, pages: res.data!.pages, chapters: res.data!.chapters };
}
