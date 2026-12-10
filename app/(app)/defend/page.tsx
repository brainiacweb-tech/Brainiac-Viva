import type { Metadata } from "next";
import Link from "next/link";
import { BrainCircuit, FileUp, Gavel, History } from "lucide-react";
import { SetupForm } from "@/components/defense/setup-form";
import { PanelistAvatar } from "@/components/panel/panelist-avatar";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { requireProfile } from "@/lib/auth";
import { getCurrentProject } from "@/lib/data/projects";
import { firstNameOf, loadTeam, type RoomSettings } from "@/lib/data/sessions";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Mock Defense" };

export default async function DefendPage({ searchParams }: { searchParams: Promise<{ focus?: string }> }) {
  const { userId } = await requireProfile();
  const supabase = await createClient();
  const { current } = await getCurrentProject(supabase, userId);
  const focus = ((await searchParams).focus ?? "").split(",").filter(Boolean);

  if (!current) {
    return (
      <>
        <PageHeader icon={Gavel} title="Mock Defense" />
        <EmptyState icon={FileUp} title="Set up your project first" body="The panel needs to know your work. Create your project and upload your chapters." action={{ href: "/project", label: "Set up project" }} />
      </>
    );
  }
  if (!current.analysis) {
    return (
      <>
        <PageHeader icon={Gavel} title="Mock Defense" />
        <EmptyState
          icon={BrainCircuit}
          title="Run your Project Analysis"
          body="Upload your Chapter 3 to unlock methodology questions, then run the analysis. The panel reads it before every question."
          action={{ href: "/project", label: "Go to my project" }}
        />
      </>
    );
  }

  const [{ data: memberships }, team, { data: recent }] = await Promise.all([
    supabase.from("room_members").select("room_id, rooms(name, settings)").eq("user_id", userId),
    loadTeam(supabase, current.id),
    supabase.from("defense_sessions").select("id, status").eq("project_id", current.id).eq("user_id", userId).eq("status", "active").order("started_at", { ascending: false }).limit(1),
  ]);
  const rooms = (memberships ?? []).map((m) => {
    const r = m.rooms as unknown as { name: string; settings: RoomSettings } | null;
    return { id: m.room_id as string, name: r?.name ?? "Room", strictness: r?.settings?.strictness };
  });
  const resume = recent?.[0];

  return (
    <>
      <PageHeader icon={Gavel} title="Mock Defense" description={`Defending: ${current.title}`} />
      {resume && (
        <Link href={`/defend/${resume.id}`} className="mb-5 flex items-center gap-3 rounded-xl border border-accent/40 bg-accent/10 p-4 hover:bg-accent/15">
          <History className="size-5 text-foreground" aria-hidden />
          <span className="flex-1 text-small">You have a defense in progress. Pick up where you stopped.</span>
          <span className="text-small font-semibold">Resume</span>
        </Link>
      )}
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardContent className="pt-5 sm:pt-6">
            <SetupForm projectId={current.id} rooms={rooms} initialFocus={focus} canTeam={team.length > 1} teamNames={team.map((m) => firstNameOf(m.full_name))} />
          </CardContent>
        </Card>
        <aside className="space-y-3">
          <p className="text-small font-semibold">Your panel</p>
          {DEFAULT_PANEL.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
              <div className="size-12 shrink-0 rounded-full p-[3px]" style={{ background: p.ringVar }}>
                <div className="size-full overflow-hidden rounded-full bg-card">
                  <PanelistAvatar id={p.id} title={p.name} />
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-small font-semibold">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.focus}</p>
              </div>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}
