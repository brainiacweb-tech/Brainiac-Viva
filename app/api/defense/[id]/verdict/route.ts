import { NextResponse } from "next/server";
import { z } from "zod";
import { buildProjectContext } from "@/lib/ai/context";
import { errorResponse, HttpError, requireApiUser } from "@/lib/api";
import { loadProjectForAi } from "@/lib/data/projects";
import { loadRoomForSession, loadSession, panelFor, toTranscript } from "@/lib/data/sessions";
import { assertDailyCap, rateLimit } from "@/lib/limits";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateVerdict } from "@/lib/verdict/engine";

export const maxDuration = 300;

/** Grades a finished session once. Scores are written with the service role so students can't forge them. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { supabase, userId, profile } = await requireApiUser();
    const id = z.string().uuid().parse((await params).id);
    rateLimit(`verdict:${userId}`, 3);
    const loaded = await loadSession(supabase, id); // RLS: only the owner can load it
    if (!loaded) throw new HttpError(404, "Session not found.");
    const { session, turns } = loaded;
    const { data: existing } = await supabase.from("verdicts").select("id").eq("session_id", id).maybeSingle();
    if (existing) return NextResponse.json({ ok: true });
    if (session.status !== "completed") throw new HttpError(409, "End the defense first.");
    const transcript = toTranscript(turns, new Map()).map((t, i) => ({ ...t, idx: turns[i]!.idx }));
    if (!transcript.some((t) => t.skipped || t.answer?.trim())) throw new HttpError(400, "No answers to grade.");

    await assertDailyCap(userId, "verdict", profile.is_pro);
    const project = await loadProjectForAi(supabase, session.project_id);
    if (!project) throw new HttpError(404, "Project not found.");
    const room = await loadRoomForSession(supabase, session.room_id);
    const v = await generateVerdict({
      context: buildProjectContext(project.ctxProject, project.docs),
      panel: panelFor(room.settings),
      strictness: session.strictness,
      turns: transcript,
      userId,
      sessionId: id,
    });

    const admin = createAdminClient();
    await Promise.all(
      v.turns.map((t) => admin.from("turns").update({ score: t.score, feedback: t.feedback, improved_answer: t.improved_answer }).eq("session_id", id).eq("idx", t.idx)),
    );
    const { error } = await admin.from("verdicts").upsert(
      {
        session_id: id,
        score: v.score,
        grade: v.grade,
        criteria: v.criteria,
        strengths: v.strengths,
        weaknesses: v.weaknesses,
        killer_questions: v.killer_questions,
        summary: v.summary,
      },
      { onConflict: "session_id" },
    );
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
