import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SessionRoom } from "@/components/defense/session-room";
import { requireProfile } from "@/lib/auth";
import { firstNameOf, loadRoomForSession, loadSession, loadTeam, panelFor } from "@/lib/data/sessions";
import { LENGTH_TURNS } from "@/lib/panel/config";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Defense Room" };
export const dynamic = "force-dynamic";

export default async function DefenseRoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { profile } = await requireProfile();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const loaded = await loadSession(supabase, id);
  if (!loaded) notFound();
  const { session, turns } = loaded;
  if (session.status === "completed") redirect(`/defend/${id}/verdict`);

  const [{ data: project }, room, team] = await Promise.all([
    supabase.from("projects").select("title").eq("id", session.project_id).single(),
    loadRoomForSession(supabase, session.room_id),
    session.team ? loadTeam(supabase, session.project_id) : Promise.resolve([]),
  ]);
  const names = new Map(team.map((m) => [m.user_id, firstNameOf(m.full_name)]));
  const elapsed = turns.reduce((n, t) => n + (t.answer_seconds ?? 0), 0);

  return (
    <SessionRoom
      sessionId={session.id}
      title={project?.title ?? "Mock defense"}
      panel={panelFor(room.settings)}
      strictness={session.strictness}
      totalTurns={LENGTH_TURNS[session.length]}
      mode={session.mode}
      voiceOn={profile.settings?.voice !== false}
      timeLimitMinutes={room.settings.time_limit_minutes ?? null}
      initialSeconds={elapsed}
      initialTurns={turns.map((t) => ({
        idx: t.idx,
        speaker: t.speaker,
        reaction: t.reaction ?? "",
        question: t.question,
        target_area: t.target_area ?? "",
        follow_up: t.follow_up,
        answer: t.answer,
        answer_seconds: t.answer_seconds,
        skipped: t.skipped,
        addressed_to_name: t.addressed_to ? (names.get(t.addressed_to) ?? null) : null,
      }))}
    />
  );
}
