import "server-only";
import { unstable_cache } from "next/cache";
import type { ContextDocument, ContextProject } from "@/lib/ai/context";
import type { Analysis } from "@/lib/ai/prompts/analysis";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * The seeded, clearly labelled demo project. Read with the service role because guests are not signed in;
 * only rows flagged is_demo are ever returned.
 */
// Cached across requests for 10 minutes: the demo project never changes between seeds.
export const loadDemoProject = unstable_cache(async () => {
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return null;
  }
  const { data: project } = await admin
    .from("projects")
    .select("id, title, department, level, abstract, analysis")
    .eq("is_demo", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!project) return null;
  const { data: docs } = await admin.from("documents").select("kind, file_name, parsed_text, chapters").eq("project_id", project.id).eq("status", "parsed");
  const ctxProject: ContextProject = {
    title: project.title as string,
    department: project.department as string | null,
    level: project.level as string | null,
    abstract: project.abstract as string | null,
    analysis: project.analysis as Analysis | null,
  };
  return { id: project.id as string, ctxProject, docs: (docs ?? []) as ContextDocument[] };
}, ["demo-project"], { revalidate: 600 });
