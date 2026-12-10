"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { actionError, HttpError, requireApiUser, type ActionResult } from "@/lib/api";
import { FREE_DEFENSES } from "@/lib/limits";
import { getSettings } from "@/lib/settings";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";

const SessionInput = z.object({
  projectId: z.string().uuid(),
  strictness: z.enum(["gentle", "standard", "hard"]),
  length: z.enum(["quick", "full", "marathon"]),
  mode: z.enum(["type", "voice"]),
  presentFirst: z.boolean(),
  team: z.boolean(),
  roomId: z.string().uuid().nullable(),
  focusAreas: z.array(z.enum(QUESTION_AREAS)).max(6),
});

export async function createSession(raw: z.input<typeof SessionInput>): Promise<ActionResult> {
  let id: string;
  try {
    const { supabase, userId, profile } = await requireApiUser();
    const input = SessionInput.parse(raw);

    const { data: project } = await supabase.from("projects").select("id, analysis").eq("id", input.projectId).maybeSingle();
    if (!project) throw new HttpError(404, "Project not found.");
    if (!project.analysis) throw new HttpError(400, "Run your Project Analysis first so the panel knows your work.");

    if (!profile.is_pro && profile.role !== "admin") {
      const { count } = await supabase
        .from("verdicts")
        .select("id, defense_sessions!inner(user_id)", { count: "exact", head: true })
        .eq("defense_sessions.user_id", userId);
      if ((count ?? 0) >= ((await getSettings()).free_defenses ?? FREE_DEFENSES)) {
        throw new HttpError(402, "You've used your free mock defense. Pro unlocks unlimited sessions (coming soon). Coaching stays free.");
      }
    }

    let roomId = input.roomId;
    if (roomId) {
      const { data: membership } = await supabase.from("room_members").select("room_id").eq("room_id", roomId).eq("user_id", userId).maybeSingle();
      if (!membership) roomId = null;
    }
    let strictness = input.strictness;
    if (roomId) {
      const { data: room } = await supabase.from("rooms").select("settings").eq("id", roomId).maybeSingle();
      const s = (room?.settings ?? {}) as { strictness?: typeof strictness };
      if (s.strictness) strictness = s.strictness; // the lecturer's room setting wins
    }

    const { data, error } = await supabase
      .from("defense_sessions")
      .insert({
        project_id: input.projectId,
        user_id: userId,
        room_id: roomId,
        strictness,
        length: input.length,
        mode: input.mode,
        present_first: input.presentFirst,
        team: input.team,
        focus_areas: input.focusAreas,
      })
      .select("id")
      .single();
    if (error) throw error;
    id = data.id;
  } catch (err) {
    return actionError(err);
  }
  redirect(`/defend/${id}`);
}

export async function abandonSession(sessionId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireApiUser();
    await supabase.from("defense_sessions").update({ status: "abandoned", ended_at: new Date().toISOString() }).eq("id", z.string().uuid().parse(sessionId));
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
