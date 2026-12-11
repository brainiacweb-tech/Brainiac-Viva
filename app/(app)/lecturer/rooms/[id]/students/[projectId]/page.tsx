import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle, ClipboardPen, UserRound } from "lucide-react";
import { Comments } from "@/components/project/comments";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { requireProfile } from "@/lib/auth";
import { loadCohort, loadOwnRoom } from "@/lib/data/cohort";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Supervisee" };
export const dynamic = "force-dynamic";

/** Supervisor view: fix-list progress and comments. Fixes and comments are readable via RLS (lecturer_can_see_project). */
export default async function SuperviseePage({ params }: { params: Promise<{ id: string; projectId: string }> }) {
  const { userId } = await requireProfile();
  const { id, projectId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id) || !/^[0-9a-f-]{36}$/.test(projectId)) notFound();
  const supabase = await createClient();
  const room = await loadOwnRoom(supabase, id, userId);
  if (!room) notFound();
  const row = (await loadCohort(room.id)).find((r) => r.project_id === projectId);
  if (!row) notFound();
  const [{ data: fixes }, { data: status }, { data: comments }] = await Promise.all([
    supabase.from("coach_outputs").select("content").eq("project_id", projectId).eq("section", "fixes").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("fix_status").select("item_key, done").eq("project_id", projectId),
    supabase.from("supervisor_comments").select("id, body, created_at, author_id, profiles:author_id(full_name)").eq("project_id", projectId).order("created_at", { ascending: false }),
  ]);
  const items = ((fixes?.content as { items?: { key: string; issue: string; chapter: string; priority: string }[] } | null)?.items ?? []);
  const done = new Set((status ?? []).filter((s) => s.done).map((s) => s.item_key));

  return (
    <>
      <PageHeader icon={UserRound} title={row.project_title ?? row.name} description={row.group.join(", ")} />
      <div className="mb-5 flex flex-wrap gap-2">
        <Button asChild variant="outline">
          <Link href={`/lecturer/rooms/${room.id}/grade/${projectId}`}>
            <ClipboardPen /> Live grading
          </Link>
        </Button>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">Fix-before-defense progress</SectionTitle>
            <SectionDescription>{items.length ? `${items.filter((i) => done.has(i.key)).length} of ${items.length} done` : "The student hasn't generated a fix list yet."}</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <ul className="space-y-2">
              {items.map((i) => (
                <li key={i.key} className="flex gap-2 text-small">
                  {done.has(i.key) ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Done" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-label="Not done" />}
                  <span>
                    {i.issue} <span className="text-xs text-muted-foreground">· {i.chapter} · {i.priority}</span>
                  </span>
                </li>
              ))}
            </ul>
          </SectionContent>
        </Section>
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">Comments to the student</SectionTitle>
            <SectionDescription>They see these on their Project page.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <Comments projectId={projectId} path={`/lecturer/rooms/${room.id}/students/${projectId}`} me={userId} comments={(comments ?? []).map((c) => ({ id: c.id as string, body: c.body as string, created_at: c.created_at as string, author: (c.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "Supervisor", mine: c.author_id === userId }))} />
          </SectionContent>
        </Section>
      </div>
    </>
  );
}
