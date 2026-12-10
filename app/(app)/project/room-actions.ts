"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, HttpError, requireApiUser, type ActionResult } from "@/lib/api";

/** Students join a lecturer's Defense Room with its code and link their current project. */
export async function joinRoom(code: string, projectId: string | null, shareScores: boolean): Promise<ActionResult> {
  try {
    const { supabase, userId } = await requireApiUser();
    const clean = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{4,10}$/, "Join codes are 6 letters or numbers.").parse(code);
    const { data: roomId, error } = await supabase.rpc("join_room", { p_code: clean, p_project: projectId });
    if (error) throw new HttpError(404, "No Defense Room with that code. Check it with your lecturer.");
    await supabase.from("room_members").update({ share_scores: shareScores }).eq("room_id", roomId).eq("user_id", userId);
    revalidatePath("/project");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function setRoomConsent(roomId: string, field: "share_scores" | "share_transcripts", value: boolean): Promise<ActionResult> {
  try {
    const { supabase, userId } = await requireApiUser();
    const { error } = await supabase.from("room_members").update({ [field]: value }).eq("room_id", z.string().uuid().parse(roomId)).eq("user_id", userId);
    if (error) throw error;
    revalidatePath("/project");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function leaveRoom(roomId: string): Promise<ActionResult> {
  try {
    const { supabase, userId } = await requireApiUser();
    const { error } = await supabase.from("room_members").delete().eq("room_id", z.string().uuid().parse(roomId)).eq("user_id", userId);
    if (error) throw error;
    revalidatePath("/project");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
