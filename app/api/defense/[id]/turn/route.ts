import { z } from "zod";
import { buildProjectContext } from "@/lib/ai/context";
import { errorResponse, HttpError, requireApiUser } from "@/lib/api";
import { loadProjectForAi } from "@/lib/data/projects";
import { firstNameOf, loadRoomForSession, loadSession, loadTeam, panelFor, toTranscript } from "@/lib/data/sessions";
import { assertDailyCap, rateLimit } from "@/lib/limits";
import { LENGTH_TURNS, PRESENTATION_TURN } from "@/lib/panel/config";
import { generatePanelTurn, sseResponse } from "@/lib/panel/engine";

export const maxDuration = 60;

const Body = z.object({
  answer: z.string().max(6000).optional(),
  seconds: z.number().int().min(0).max(3600).optional(),
  skipped: z.boolean().optional(),
});

/**
 * Saves the answer to the open question (if any), then streams the next panel turn.
 * Event stream: thinking → delta* → turn, or done when the session has asked all its questions.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  let ctx: Awaited<ReturnType<typeof prepare>>;
  try {
    ctx = await prepare(req, (await params).id);
  } catch (err) {
    return errorResponse(err);
  }
  const { supabase, userId, session, turns, body } = ctx;

  return sseResponse(async (send) => {
    const open = turns.at(-1);
    if (open && open.answer === null && !open.skipped) {
      if (!body.skipped && !body.answer?.trim()) throw new HttpError(400, "Answer the question, or tap \"I don't know\".");
      const update = { answer: body.skipped ? null : body.answer!.trim(), answer_seconds: body.seconds ?? null, skipped: Boolean(body.skipped) };
      const { error } = await supabase.from("turns").update(update).eq("id", open.id);
      if (error) throw error;
      Object.assign(open, update);
    }

    const total = LENGTH_TURNS[session.length];
    if (turns.length >= total) {
      send({ type: "done" });
      return;
    }

    const room = await loadRoomForSession(supabase, session.room_id);
    const panel = panelFor(room.settings);
    const team = session.team ? await loadTeam(supabase, session.project_id) : [];
    const names = new Map(team.map((m) => [m.user_id, firstNameOf(m.full_name)]));
    const addressTo = team.length > 1 ? team[turns.length % team.length]! : null;

    // Opening presentation: a fixed prompt, no AI call.
    if (turns.length === 0 && session.present_first) {
      const t = PRESENTATION_TURN(panel);
      await insertTurn(supabase, session.id, 0, { ...t, addressed_to: null });
      send({ type: "turn", turn: { ...t, target_area: t.target_area as never, idx: 0 } });
      return;
    }

    await assertDailyCap(userId, "panel", ctx.isPro);
    const loaded = await loadProjectForAi(supabase, session.project_id);
    if (!loaded) throw new HttpError(404, "Project not found.");
    const context = buildProjectContext(loaded.ctxProject, loaded.docs, session.focus_areas.join(" "));

    const turn = await generatePanelTurn(
      {
        context,
        userId,
        sessionId: session.id,
        input: {
          panel,
          strictness: session.strictness,
          totalTurns: total,
          turns: toTranscript(turns, names),
          discipline: loaded.project.analysis?.discipline ?? null,
          focusAreas: session.focus_areas,
          roomQuestions: room.questions,
          team: addressTo ? { names: team.map((m) => firstNameOf(m.full_name)), addressTo: firstNameOf(addressTo.full_name) } : null,
        },
      },
      send,
    );
    const idx = turns.length;
    await insertTurn(supabase, session.id, idx, { ...turn, addressed_to: addressTo?.user_id ?? null });
    send({ type: "turn", turn: { ...turn, idx, addressed_to_name: addressTo ? firstNameOf(addressTo.full_name) : null } });
  });
}

async function prepare(req: Request, rawId: string) {
  const { supabase, userId, profile } = await requireApiUser();
  const id = z.string().uuid().parse(rawId);
  rateLimit(`turn:${userId}`, 20);
  const body = Body.parse(await req.json().catch(() => ({})));
  const loaded = await loadSession(supabase, id);
  if (!loaded) throw new HttpError(404, "Session not found.");
  if (loaded.session.status === "completed" || loaded.session.status === "abandoned") throw new HttpError(409, "This defense has ended.");
  return { supabase, userId, isPro: profile.is_pro, body, ...loaded };
}

async function insertTurn(
  supabase: Awaited<ReturnType<typeof requireApiUser>>["supabase"],
  sessionId: string,
  idx: number,
  t: { speaker: string; reaction: string; question: string; target_area: string; follow_up: boolean; addressed_to: string | null },
) {
  const { error } = await supabase.from("turns").insert({
    session_id: sessionId,
    idx,
    speaker: t.speaker,
    reaction: t.reaction || null,
    question: t.question,
    target_area: t.target_area,
    follow_up: t.follow_up,
    addressed_to: t.addressed_to,
  });
  if (error) throw error;
}
