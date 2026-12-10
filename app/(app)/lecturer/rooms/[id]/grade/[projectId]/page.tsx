import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClipboardPen } from "lucide-react";
import { LiveGrading } from "@/components/lecturer/live-grading";
import { PageHeader } from "@/components/shell/page-header";
import { startLiveGrading } from "@/app/(app)/lecturer/actions";
import { requireProfile } from "@/lib/auth";
import { loadOwnRoom } from "@/lib/data/cohort";
import type { Analysis } from "@/lib/ai/prompts/analysis";
import { DEFAULT_RUBRIC } from "@/lib/rubric";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Live Grading" };
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function LiveGradingPage({ params }: { params: Promise<{ id: string; projectId: string }> }) {
  const { userId } = await requireProfile();
  const { id, projectId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^[0-9a-f-]{36}$/.test(projectId)) notFound();
  const supabase = await createClient();
  const room = await loadOwnRoom(supabase, id, userId);
  if (!room) notFound();
  let gradingId: string;
  try {
    gradingId = await startLiveGrading(room.id, projectId);
  } catch {
    notFound();
  }
  // Only the title, the analysis summary and members' names: never the documents themselves.
  const admin = createAdminClient();
  const [{ data: project }, { data: grading }, { data: members }] = await Promise.all([
    admin.from("projects").select("title, department, level, analysis").eq("id", projectId).single(),
    supabase.from("live_gradings").select("notes, draft, final").eq("id", gradingId).single(),
    admin.from("project_members").select("profiles(full_name)").eq("project_id", projectId),
  ]);
  const a = project?.analysis as Analysis | null;
  const names = (members ?? []).map((m) => (m.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "Student");

  return (
    <>
      <PageHeader icon={ClipboardPen} title="Live Grading" description={`${project?.title ?? "Project"} · ${names.join(", ")}`} />
      <LiveGrading
        gradingId={gradingId}
        rubric={room.rubric?.length ? room.rubric : DEFAULT_RUBRIC}
        summary={a?.summary ?? []}
        weaknesses={(a?.weaknesses ?? []).map((w) => w.issue)}
        initialNotes={(grading?.notes ?? {}) as Record<string, string>}
        initialDraft={grading?.draft ?? null}
        finalSaved={Boolean(grading?.final)}
      />
    </>
  );
}
