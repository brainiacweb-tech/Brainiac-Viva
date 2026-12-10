"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import { actionError, HttpError, requireApiUser, type ActionResult } from "@/lib/api";
import { DEFAULT_RUBRIC } from "@/lib/rubric";

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");

async function requireLecturer() {
  const ctx = await requireApiUser();
  if (ctx.profile.role !== "lecturer" && ctx.profile.role !== "admin") throw new HttpError(403, "Only lecturers can manage Defense Rooms.");
  if (ctx.profile.role === "lecturer" && ctx.profile.lecturer_status !== "approved") throw new HttpError(403, "Your lecturer account is still being verified.");
  return ctx;
}

const Settings = z.object({
  time_limit_minutes: z.number().int().min(5).max(90),
  strictness: z.enum(["gentle", "standard", "hard"]).optional(),
  focus_areas: z.array(z.enum(QUESTION_AREAS)).max(6),
  external_examiner: z.boolean(),
  panel: z
    .array(z.object({ id: z.enum(["mensah", "owusu", "asante", "external"]), name: z.string().max(60).optional(), role: z.string().max(60).optional(), focus: z.string().max(240).optional() }))
    .max(4)
    .optional(),
});
const Rubric = z.array(z.object({ key: z.string().min(1).max(40), label: z.string().min(1).max(60), weight: z.number().int().min(0).max(100), description: z.string().max(160).optional() })).min(1).max(12);

export async function createRoom(form: FormData): Promise<ActionResult> {
  let id: string;
  try {
    const { supabase, userId } = await requireLecturer();
    const name = z.string().trim().min(3).max(80).parse(form.get("name"));
    const minutes = z.coerce.number().int().min(5).max(90).parse(form.get("time_limit") || 15);
    let lastErr: unknown;
    for (let i = 0; i < 5; i++) {
      const { data, error } = await supabase
        .from("rooms")
        .insert({ lecturer_id: userId, name, join_code: newCode(), rubric: DEFAULT_RUBRIC, settings: { time_limit_minutes: minutes, focus_areas: [], external_examiner: false } })
        .select("id")
        .single();
      if (!error) {
        id = data.id;
        break;
      }
      lastErr = error;
    }
    if (!id!) throw lastErr;
  } catch (err) {
    return actionError(err);
  }
  redirect(`/lecturer/rooms/${id}`);
}

export async function updateRoom(roomId: string, input: { name: string; settings: z.input<typeof Settings>; rubric: z.input<typeof Rubric> }): Promise<ActionResult> {
  try {
    const { supabase } = await requireLecturer();
    const rubric = Rubric.parse(input.rubric);
    if (rubric.reduce((n, c) => n + c.weight, 0) !== 100) throw new HttpError(400, "Rubric weights must add up to 100.");
    const { error } = await supabase
      .from("rooms")
      .update({ name: z.string().trim().min(3).max(80).parse(input.name), settings: Settings.parse(input.settings), rubric })
      .eq("id", z.string().uuid().parse(roomId));
    if (error) throw error;
    revalidatePath(`/lecturer/rooms/${roomId}`);
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function deleteRoom(roomId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireLecturer();
    const { error } = await supabase.from("rooms").delete().eq("id", z.string().uuid().parse(roomId));
    if (error) throw error;
  } catch (err) {
    return actionError(err);
  }
  redirect("/lecturer/rooms");
}

export async function addRoomQuestion(roomId: string, area: string, question: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireLecturer();
    const { error } = await supabase.from("room_questions").insert({ room_id: z.string().uuid().parse(roomId), area: z.enum(QUESTION_AREAS).parse(area), question: z.string().trim().min(8).max(400).parse(question) });
    if (error) throw error;
    revalidatePath(`/lecturer/rooms/${roomId}`);
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function deleteRoomQuestion(roomId: string, questionId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireLecturer();
    const { error } = await supabase.from("room_questions").delete().eq("id", z.string().uuid().parse(questionId)).eq("room_id", roomId);
    if (error) throw error;
    revalidatePath(`/lecturer/rooms/${roomId}`);
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function removeStudent(roomId: string, userId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireLecturer();
    const { error } = await supabase.from("room_members").delete().eq("room_id", z.string().uuid().parse(roomId)).eq("user_id", z.string().uuid().parse(userId));
    if (error) throw error;
    revalidatePath(`/lecturer/rooms/${roomId}`);
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function addComment(projectId: string, body: string, path: string): Promise<ActionResult> {
  try {
    const { supabase, userId } = await requireApiUser();
    const { error } = await supabase.from("supervisor_comments").insert({ project_id: z.string().uuid().parse(projectId), author_id: userId, body: z.string().trim().min(1).max(2000).parse(body) });
    if (error) throw error;
    revalidatePath(path);
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

/** Opens (or reuses) the lecturer's Live Grading sheet for a student's project in their room. */
export async function startLiveGrading(roomId: string, projectId: string): Promise<string> {
  const { supabase, userId } = await requireLecturer();
  const { data: link } = await supabase.from("room_members").select("user_id").eq("room_id", roomId).eq("project_id", projectId).limit(1).maybeSingle();
  if (!link) throw new HttpError(403, "This project isn't in your room.");
  const { data: existing } = await supabase.from("live_gradings").select("id").eq("room_id", roomId).eq("project_id", projectId).is("final", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (existing) return existing.id as string;
  const { data, error } = await supabase.from("live_gradings").insert({ room_id: roomId, project_id: projectId, lecturer_id: userId }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

export async function saveLiveNotes(gradingId: string, notes: Record<string, string>): Promise<ActionResult> {
  try {
    const { supabase } = await requireLecturer();
    const { error } = await supabase.from("live_gradings").update({ notes: z.record(z.string(), z.string().max(4000)).parse(notes) }).eq("id", z.string().uuid().parse(gradingId));
    if (error) throw error;
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function saveFinalGrade(gradingId: string, final: { criteria: { key: string; score: number; comment: string }[]; feedback: string; total: number }): Promise<ActionResult> {
  try {
    const { supabase } = await requireLecturer();
    const parsed = z
      .object({
        criteria: z.array(z.object({ key: z.string(), score: z.number().int().min(0).max(100), comment: z.string().max(1000) })),
        feedback: z.string().max(4000),
        total: z.number().int().min(0).max(100),
      })
      .parse(final);
    const { error } = await supabase.from("live_gradings").update({ final: { ...parsed, saved_at: new Date().toISOString() } }).eq("id", z.string().uuid().parse(gradingId));
    if (error) throw error;
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
