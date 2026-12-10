import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, FolderOpen, Plus, ShieldCheck } from "lucide-react";
import { AnalysisPanel } from "@/components/project/analysis-panel";
import { DangerZone } from "@/components/project/danger-zone";
import { DocumentList } from "@/components/project/document-list";
import { GroupPanel, type GroupMember } from "@/components/project/group-panel";
import { RoomsCard, type JoinedRoom } from "@/components/project/rooms-card";
import { Comments } from "@/components/project/comments";
import { ProjectForm } from "@/components/project/project-form";
import { ProjectSwitcher } from "@/components/project/project-switcher";
import { Uploader } from "@/components/project/uploader";
import { PageHeader } from "@/components/shell/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { loadProgress } from "@/lib/data/progress";
import { daysUntil, getCurrentProject, listDocuments } from "@/lib/data/projects";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import { areaStrength } from "@/lib/group";
import { readiness } from "@/lib/scoring";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Project" };
export const maxDuration = 120; // document parsing runs in this route's server actions

export default async function ProjectPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const { userId, profile } = await requireProfile();
  const supabase = await createClient();
  const { current, projects } = await getCurrentProject(supabase, userId);

  if (!current) {
    return (
      <>
        <PageHeader icon={FolderOpen} title="Set up your project" description="Tell us what you're defending. You can edit all of this later." />
        <Card className="max-w-2xl">
          <CardContent className="pt-5 sm:pt-6">
            <ProjectForm defaultLevel={profile.level} defaultDepartment={profile.programme ?? profile.department} />
          </CardContent>
        </Card>
        <PrivacyNote />
      </>
    );
  }

  const docs = await listDocuments(supabase, current.id);
  const [{ data: stats }, { data: ownerRows }, progress, { data: roomRows }, { data: commentRows }] = await Promise.all([
    supabase.rpc("project_member_stats", { p_project: current.id }),
    supabase.from("area_owners").select("area, user_id").eq("project_id", current.id),
    loadProgress(supabase, userId, current.id),
    supabase.from("room_members").select("room_id, share_scores, share_transcripts, rooms(name)").eq("user_id", userId).eq("project_id", current.id),
    supabase.from("supervisor_comments").select("id, body, created_at, author_id, profiles:author_id(full_name)").eq("project_id", current.id).order("created_at", { ascending: false }).limit(20),
  ]);
  const rooms: JoinedRoom[] = (roomRows ?? []).map((r) => ({ room_id: r.room_id as string, name: (r.rooms as unknown as { name: string } | null)?.name ?? "Room", share_scores: r.share_scores as boolean, share_transcripts: r.share_transcripts as boolean }));
  const comments = (commentRows ?? []).map((c) => ({ id: c.id as string, body: c.body as string, created_at: c.created_at as string, author: (c.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "Supervisor", mine: c.author_id === userId }));
  const members = ((stats ?? []) as GroupMember[]).sort((a, b) => (a.member_role === "owner" ? -1 : b.member_role === "owner" ? 1 : 0));
  const owners = Object.fromEntries((ownerRows ?? []).map((o) => [o.area as string, o.user_id as string]));
  // Team readiness: the group's average latest score, how many areas have a confident owner, and fixes done.
  const scored = members.map((m) => m.last_score).filter((v): v is number => v !== null);
  const teamReadiness = readiness({
    recentScores: scored.length ? [Math.round(scored.reduce((a, b) => a + b, 0) / scored.length)] : [],
    areasCovered: QUESTION_AREAS.filter((a) => {
      const o = members.find((m) => m.user_id === owners[a]);
      return o && (areaStrength(o.last_criteria, a) ?? 0) >= 60;
    }).length,
    totalAreas: QUESTION_AREAS.length,
    fixesDone: progress.fixesDone,
    fixesTotal: progress.fixesTotal,
  });
  const days = daysUntil(current.defense_date);
  const isOwner = current.owner_id === userId;

  return (
    <>
      <PageHeader icon={FolderOpen} title={current.title} description={[current.level, current.department].filter(Boolean).join(" · ") || undefined}>
        <div className="flex flex-wrap items-center gap-2">
          {days !== null && (
            <Badge variant={days <= 7 && days >= 0 ? "accent" : "outline"} className="h-9 px-3 text-small">
              <CalendarDays className="size-4" aria-hidden />
              {days > 0 ? `${days} days to defense` : days === 0 ? "Defense is today" : "Defense date passed"}
            </Badge>
          )}
          {projects.length > 1 && <ProjectSwitcher projects={projects.map((p) => ({ id: p.id, title: p.title }))} currentId={current.id} />}
          <Button asChild variant="outline" size="sm" className="h-9">
            <Link href="/project/new">
              <Plus /> New
            </Link>
          </Button>
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Documents</CardTitle>
              <CardDescription>Chapters (PDF or Word) and your slides. The more of the thesis you upload, the sharper the panel.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <DocumentList docs={docs} />
              <Uploader projectId={current.id} />
            </CardContent>
          </Card>
          <AnalysisPanel projectId={current.id} analysis={current.analysis} status={current.status} hasDocs={docs.length > 0} />
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-body">Project details</CardTitle>
            </CardHeader>
            <CardContent>
              <ProjectForm initial={current} />
            </CardContent>
          </Card>
          <GroupPanel
            projectId={current.id}
            projectTitle={current.title}
            me={userId}
            isOwner={isOwner}
            members={members}
            owners={owners}
            teamReadiness={teamReadiness}
          />
          <RoomsCard projectId={current.id} rooms={rooms} initialCode={code} />
          {comments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-body">Supervisor comments</CardTitle>
              </CardHeader>
              <CardContent>
                <Comments projectId={current.id} path="/project" me={userId} comments={comments} />
              </CardContent>
            </Card>
          )}
          <PrivacyNote />
          {isOwner && <DangerZone projectId={current.id} title={current.title} />}
        </aside>
      </div>
    </>
  );
}

function PrivacyNote() {
  return (
    <p className="mt-6 flex items-start gap-2 rounded-lg bg-secondary/60 px-4 py-3 text-small text-secondary-foreground lg:mt-0">
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
      Your documents are private to you and your group. Delete anytime.
    </p>
  );
}
