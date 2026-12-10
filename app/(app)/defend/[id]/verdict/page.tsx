import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Award } from "lucide-react";
import { Deliberating } from "@/components/verdict/deliberating";
import { VerdictView, type VerdictData } from "@/components/verdict/verdict-view";
import { PageHeader } from "@/components/shell/page-header";
import { requireProfile } from "@/lib/auth";
import { loadRoomForSession, loadSession, panelFor } from "@/lib/data/sessions";
import { STRICTNESS_LABEL } from "@/lib/panel/config";
import { focusAreasFor } from "@/lib/scoring";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Verdict" };
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export default async function VerdictPage({ params }: { params: Promise<{ id: string }> }) {
  await requireProfile();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  const loaded = await loadSession(supabase, id);
  if (!loaded) notFound();
  const { session, turns } = loaded;
  if (session.status === "active" || session.status === "paused") redirect(`/defend/${id}`);

  const { data: verdict } = await supabase.from("verdicts").select("*").eq("session_id", id).maybeSingle();
  if (!verdict) {
    if (session.status === "abandoned") notFound();
    return <Deliberating sessionId={id} />;
  }
  const room = await loadRoomForSession(supabase, session.room_id);
  const panel = panelFor(room.settings);
  const v = verdict as unknown as VerdictData;
  const date = new Date(session.started_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <PageHeader icon={Award} title="Verdict" description={`${STRICTNESS_LABEL[session.strictness]} panel · ${turns.length} questions · ${date}`} />
      <VerdictView
        verdict={v}
        retryHref={`/defend?focus=${encodeURIComponent(focusAreasFor(v.criteria).join(","))}`}
        shareUrl={`/api/og/score?s=${v.score}&g=${v.grade}`}
        turns={turns
          .filter((t) => t.answer !== null || t.skipped)
          .map((t) => ({
            idx: t.idx,
            speaker: panel.find((p) => p.id === t.speaker)?.name ?? t.speaker,
            question: t.question,
            answer: t.answer,
            skipped: t.skipped,
            score: t.score,
            feedback: t.feedback,
            improved_answer: t.improved_answer,
          }))}
      />
    </>
  );
}
