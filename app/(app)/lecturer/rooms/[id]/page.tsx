import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { School } from "lucide-react";
import { CohortTable } from "@/components/lecturer/cohort-table";
import { QuestionBank } from "@/components/lecturer/question-bank";
import { RoomSettings } from "@/components/lecturer/room-settings";
import { RoomTabs } from "@/components/lecturer/room-tabs";
import { CopyCode } from "@/components/lecturer/copy-code";
import { PageHeader } from "@/components/shell/page-header";
import { Section, SectionContent } from "@/components/ui/section";
import { requireProfile } from "@/lib/auth";
import { loadCohort, loadOwnRoom } from "@/lib/data/cohort";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Defense Room" };
export const dynamic = "force-dynamic";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await requireProfile();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const room = await loadOwnRoom(supabase, id, userId);
  if (!room) notFound();
  const [rows, { data: questions }] = await Promise.all([loadCohort(room.id), supabase.from("room_questions").select("id, area, question").eq("room_id", room.id).order("area")]);
  const sharing = rows.filter((r) => r.shared);
  const avg = sharing.length ? Math.round(sharing.reduce((n, r) => n + (r.readiness ?? 0), 0) / sharing.length) : null;

  return (
    <>
      <PageHeader icon={School} title={room.name} description="Scores appear only for students who chose to share them. You never see their documents." />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Section className="pt-3">
          <SectionContent className="space-y-1">
            <p className="text-xs text-muted-foreground">Join code</p>
            <CopyCode code={room.join_code} />
          </SectionContent>
        </Section>
        <Section className="pt-3">
          <SectionContent className="space-y-1">
            <p className="text-xs text-muted-foreground">Students</p>
            <p className="font-display text-title font-semibold">
              {rows.length} <span className="text-small font-normal text-muted-foreground">({sharing.length} sharing)</span>
            </p>
          </SectionContent>
        </Section>
        <Section className="pt-3">
          <SectionContent className="space-y-1">
            <p className="text-xs text-muted-foreground">Average readiness (sharing)</p>
            <p className="font-display text-title font-semibold">{avg === null ? "–" : `${avg}%`}</p>
          </SectionContent>
        </Section>
      </div>
      <RoomTabs
        tabs={[
          { id: "cohort", label: "Cohort", content: <CohortTable roomId={room.id} rows={rows} roomName={room.name} /> },
          { id: "questions", label: `Question bank (${questions?.length ?? 0})`, content: <QuestionBank roomId={room.id} questions={(questions ?? []) as { id: string; area: string; question: string }[]} /> },
          { id: "settings", label: "Settings & rubric", content: <RoomSettings room={room} /> },
        ]}
      />
    </>
  );
}
