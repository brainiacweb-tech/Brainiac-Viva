"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { callStructured, MODELS, textBlock } from "@/lib/ai/client";
import {
  mockProjectDetails,
  ProjectDetailsSchema,
  projectDetailsSystem,
  projectDetailsUserMessage,
  titleFromFileName,
} from "@/lib/ai/prompts/projectDetails";
import { actionError, HttpError, requireApiUser, type ActionResult } from "@/lib/api";
import { assertDailyCap, rateLimit } from "@/lib/limits";
import { CURRENT_PROJECT_COOKIE } from "@/lib/data/projects";
import { MAX_UPLOAD_BYTES, parseDocument, sniffExt } from "@/lib/docs/parse";

const uuid = z.string().uuid();

const ProjectInput = z.object({
  title: z.string().trim().min(3, "Give your project a title (at least 3 characters).").max(300),
  department: z.string().trim().max(160).optional().transform((v) => v || null),
  level: z.enum(["BSc", "HND", "MSc", "MPhil", "Other"]).optional().nullable(),
  defense_date: z
    .string()
    .optional()
    .transform((v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)),
  abstract: z.string().trim().max(6000).optional().transform((v) => v || null),
});

function formToObject(form: FormData) {
  return Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
}

type ApiUser = Awaited<ReturnType<typeof requireApiUser>>;

/** Inserts the project, makes it the current one, and refreshes the app shell. */
async function insertProject({ supabase, userId, profile }: ApiUser, input: z.infer<typeof ProjectInput>) {
  if (profile.role !== "student" && profile.role !== "admin") throw new HttpError(403, "Projects are for student accounts.");
  const { data, error } = await supabase
    .from("projects")
    .insert({ ...input, owner_id: userId })
    .select("id")
    .single();
  if (error) throw error;
  (await cookies()).set(CURRENT_PROJECT_COOKIE, data.id, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
  return data.id as string;
}

export async function createProject(_: unknown, form: FormData): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireApiUser();
    const input = ProjectInput.parse({ ...formToObject(form), level: form.get("level") || user.profile.level || null });
    return { ok: true, data: { id: await insertProject(user, input) } };
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? "Check the form." };
    return actionError(err);
  }
}

export async function updateProject(projectId: string, _: unknown, form: FormData): Promise<ActionResult> {
  try {
    const { supabase } = await requireApiUser();
    const input = ProjectInput.parse({ ...formToObject(form), level: form.get("level") || null });
    const { error } = await supabase.from("projects").update(input).eq("id", uuid.parse(projectId));
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? "Check the form." };
    return actionError(err);
  }
}

export async function setCurrentProject(projectId: string) {
  const { supabase, userId } = await requireApiUser();
  const { data } = await supabase.from("project_members").select("project_id").eq("project_id", uuid.parse(projectId)).eq("user_id", userId).maybeSingle();
  if (!data) return;
  (await cookies()).set(CURRENT_PROJECT_COOKIE, projectId, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}

/** Owner deletes the project: storage files first, then the row (cascades to documents, sessions, coaching). */
export async function deleteProject(projectId: string): Promise<ActionResult> {
  try {
    const { supabase, userId } = await requireApiUser();
    const id = uuid.parse(projectId);
    const { data: project } = await supabase.from("projects").select("owner_id").eq("id", id).maybeSingle();
    if (!project || project.owner_id !== userId) throw new HttpError(403, "Only the project owner can delete it.");
    const { data: docs } = await supabase.from("documents").select("storage_path").eq("project_id", id);
    const paths = (docs ?? []).map((d) => d.storage_path as string);
    if (paths.length) await supabase.storage.from("documents").remove(paths);
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) throw error;
    (await cookies()).delete(CURRENT_PROJECT_COOKIE);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

const RegisterInput = z.object({
  projectId: uuid,
  storagePath: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(pdf|docx|pptx)$/),
  fileName: z.string().trim().min(1).max(200),
  kind: z.enum(["chapters", "slides", "other"]),
});

/**
 * Called after the browser uploaded the file straight to private storage.
 * Downloads it with the user's own session (storage RLS), checks the real file type and size, parses it.
 */
export async function registerDocument(raw: z.input<typeof RegisterInput>): Promise<ActionResult<{ pages: number; chapters: number }>> {
  let cleanup: (() => Promise<unknown>) | null = null;
  try {
    const { supabase } = await requireApiUser();
    const input = RegisterInput.parse(raw);
    if (!input.storagePath.startsWith(`${input.projectId}/`)) throw new HttpError(400, "That upload doesn't belong to this project.");
    cleanup = () => supabase.storage.from("documents").remove([input.storagePath]);

    const { data: blob, error: dlErr } = await supabase.storage.from("documents").download(input.storagePath);
    if (dlErr || !blob) throw new HttpError(404, "We couldn't find the uploaded file. Please upload it again.");
    if (blob.size > MAX_UPLOAD_BYTES) throw new HttpError(413, "Files must be 25 MB or smaller.");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const ext = sniffExt(bytes, input.storagePath);
    if (!ext) throw new HttpError(415, "Only PDF, Word (.docx) and PowerPoint (.pptx) files are supported.");

    let parsed;
    try {
      parsed = await parseDocument(bytes, ext);
    } catch {
      throw new HttpError(422, "We couldn't read text from that file. If it's a scanned PDF, export it from Word instead.");
    }
    if (parsed.text.length < 200) {
      throw new HttpError(422, "That file has almost no readable text. Scanned pages can't be read yet; upload the Word or text-based PDF version.");
    }

    const { error } = await supabase.from("documents").insert({
      project_id: input.projectId,
      kind: ext === "pptx" ? "slides" : input.kind,
      file_name: input.fileName,
      storage_path: input.storagePath,
      parsed_text: parsed.text,
      chapters: parsed.chapters,
      pages: parsed.pages,
      status: "parsed",
    });
    if (error) throw error;
    cleanup = null;
    // New material: the old analysis no longer reflects everything uploaded.
    await supabase.from("projects").update({ status: "draft" }).eq("id", input.projectId).neq("status", "analysing");
    revalidatePath("/project");
    return { ok: true, data: { pages: parsed.pages, chapters: parsed.chapters.length } };
  } catch (err) {
    if (cleanup) await cleanup().catch(() => undefined);
    return actionError(err);
  }
}

export async function deleteDocument(documentId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireApiUser();
    const { data: doc } = await supabase.from("documents").select("storage_path").eq("id", uuid.parse(documentId)).maybeSingle();
    if (!doc) throw new HttpError(404, "Document not found.");
    await supabase.storage.from("documents").remove([doc.storage_path as string]);
    const { error } = await supabase.from("documents").delete().eq("id", documentId);
    if (error) throw error;
    revalidatePath("/project");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

/**
 * Upload-first setup, step 1: a project the uploaded file can live in (storage paths start with the project id).
 * The title comes from the file name until extractProjectDetails reads the real one.
 */
export async function startProjectFromUpload(fileName: string): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireApiUser();
    const input = ProjectInput.parse({
      title: titleFromFileName(z.string().max(300).parse(fileName)),
      department: user.profile.programme ?? user.profile.department ?? undefined,
      level: user.profile.level ?? null,
    });
    return { ok: true, data: { id: await insertProject(user, input) } };
  } catch (err) {
    return actionError(err);
  }
}

export type ExtractedDetails = { title: string; department: string | null; level: string | null; abstract: string | null; found: boolean };

/**
 * Upload-first setup, step 2: reads the title page and abstract of the project's first report and saves what it
 * finds. Copied from the document, never written. Fields it can't find keep their current value.
 */
export async function extractProjectDetails(projectId: string): Promise<ActionResult<ExtractedDetails>> {
  try {
    const { supabase, userId, profile } = await requireApiUser();
    const id = uuid.parse(projectId);
    rateLimit(`project-details:${userId}`, 5);
    await assertDailyCap(userId, "project_details", profile.is_pro);

    const [{ data: project }, { data: doc }] = await Promise.all([
      supabase.from("projects").select("title, department, level, abstract").eq("id", id).maybeSingle(),
      supabase
        .from("documents")
        .select("file_name, parsed_text")
        .eq("project_id", id)
        .neq("kind", "slides")
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);
    if (!project) throw new HttpError(404, "Project not found.");
    const current = {
      title: project.title as string,
      department: (project.department as string | null) ?? null,
      level: (project.level as string | null) ?? null,
      abstract: (project.abstract as string | null) ?? null,
    };
    if (!doc?.parsed_text) return { ok: true, data: { ...current, found: false } };

    const { data: found } = await callStructured({
      kind: "project_details",
      model: MODELS.fast,
      system: [textBlock(projectDetailsSystem())],
      messages: [{ role: "user", content: projectDetailsUserMessage(doc.file_name as string, doc.parsed_text as string) }],
      schema: ProjectDetailsSchema,
      maxTokens: 3000,
      effort: "low",
      userId,
      mock: mockProjectDetails,
    });

    const clean = (v: string | null, max: number) => {
      const t = v?.replace(/[ \t]+\n/g, "\n").trim();
      return t ? t.slice(0, max) : null;
    };
    const title = clean(found.title, 300);
    const next = {
      title: title && title.length >= 3 ? title : current.title,
      department: clean(found.department, 160) ?? current.department,
      level: found.level ?? current.level,
      abstract: clean(found.abstract, 6000) ?? current.abstract,
    };
    const { error } = await supabase.from("projects").update(next).eq("id", id);
    if (error) throw error;
    revalidatePath("/", "layout");
    return { ok: true, data: { ...next, found: Boolean(title || found.abstract || found.department || found.level) } };
  } catch (err) {
    return actionError(err);
  }
}
