import "server-only";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Analysis } from "@/lib/ai/prompts/analysis";
import type { ContextDocument, ContextProject } from "@/lib/ai/context";
import type { Chapter } from "@/lib/docs/text";

export const CURRENT_PROJECT_COOKIE = "bv_project";

export interface ProjectRow {
  id: string;
  owner_id: string;
  title: string;
  department: string | null;
  level: string | null;
  defense_date: string | null;
  abstract: string | null;
  analysis: Analysis | null;
  status: "draft" | "parsing" | "analysing" | "ready" | "error";
  is_demo: boolean;
  created_at: string;
}

export interface DocumentMeta {
  id: string;
  project_id: string;
  kind: "chapters" | "slides" | "other";
  file_name: string;
  pages: number | null;
  status: string;
  chapters: Chapter[] | null;
  created_at: string;
}

const PROJECT_COLS = "id, owner_id, title, department, level, defense_date, abstract, analysis, status, is_demo, created_at";

/** Projects the user belongs to (RLS limits rows to memberships), newest first. */
export async function listMyProjects(supabase: SupabaseClient, userId: string): Promise<ProjectRow[]> {
  const { data: memberships } = await supabase.from("project_members").select("project_id").eq("user_id", userId);
  const ids = (memberships ?? []).map((m) => m.project_id as string);
  if (ids.length === 0) return [];
  const { data } = await supabase.from("projects").select(PROJECT_COLS).in("id", ids).order("created_at", { ascending: false });
  return (data ?? []) as ProjectRow[];
}

/** The project the user is working on: the cookie choice if still valid, else the newest. */
export async function getCurrentProject(supabase: SupabaseClient, userId: string) {
  const projects = await listMyProjects(supabase, userId);
  const chosen = (await cookies()).get(CURRENT_PROJECT_COOKIE)?.value;
  const current = projects.find((p) => p.id === chosen) ?? projects[0] ?? null;
  return { current, projects };
}

export async function listDocuments(supabase: SupabaseClient, projectId: string): Promise<DocumentMeta[]> {
  const { data } = await supabase
    .from("documents")
    .select("id, project_id, kind, file_name, pages, status, chapters, created_at")
    .eq("project_id", projectId)
    .order("created_at");
  return (data ?? []) as DocumentMeta[];
}

/** Everything the AI engines need. RLS guarantees the caller is a project member. */
export async function loadProjectForAi(supabase: SupabaseClient, projectId: string) {
  const { data: project } = await supabase.from("projects").select(PROJECT_COLS).eq("id", projectId).maybeSingle<ProjectRow>();
  if (!project) return null;
  const { data: docs } = await supabase
    .from("documents")
    .select("kind, file_name, parsed_text, chapters")
    .eq("project_id", projectId)
    .eq("status", "parsed")
    .order("created_at");
  const ctxProject: ContextProject = {
    title: project.title,
    department: project.department,
    level: project.level,
    abstract: project.abstract,
    analysis: project.analysis,
  };
  return { project, ctxProject, docs: (docs ?? []) as ContextDocument[] };
}

export function daysUntil(date: string | null) {
  if (!date) return null;
  const ms = new Date(`${date}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime();
  return Math.round(ms / 86_400_000);
}
