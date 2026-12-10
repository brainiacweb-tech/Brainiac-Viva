"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import { actionError, HttpError, requireApiUser, type ActionResult } from "@/lib/api";
import { CURRENT_PROJECT_COOKIE } from "@/lib/data/projects";

const appUrl = () => process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000";

/** Creates a 14-day invite link. We don't send email: the student shares the link (WhatsApp, email, SMS). */
export async function createInvite(projectId: string, email?: string): Promise<ActionResult<{ url: string }>> {
  try {
    const { supabase, userId } = await requireApiUser();
    const { data, error } = await supabase
      .from("project_invites")
      .insert({ project_id: z.string().uuid().parse(projectId), created_by: userId, email: email ? z.string().email().parse(email) : null })
      .select("token")
      .single();
    if (error) throw error;
    return { ok: true, data: { url: `${appUrl()}/invite/${data.token}` } };
  } catch (err) {
    return actionError(err);
  }
}

export async function acceptInvite(token: string): Promise<ActionResult<{ projectId: string }>> {
  try {
    const { supabase } = await requireApiUser();
    const { data, error } = await supabase.rpc("accept_project_invite", { p_token: z.string().min(10).max(100).parse(token) });
    if (error) throw new HttpError(400, "This invite link is invalid or has expired. Ask your group for a new one.");
    (await cookies()).set(CURRENT_PROJECT_COOKIE, data as string, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return { ok: true, data: { projectId: data as string } };
  } catch (err) {
    return actionError(err);
  }
}

export async function setAreaOwner(projectId: string, area: string, userId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireApiUser();
    const { error } = await supabase.from("area_owners").upsert({
      project_id: z.string().uuid().parse(projectId),
      area: z.enum(QUESTION_AREAS).parse(area),
      user_id: z.string().uuid().parse(userId),
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    revalidatePath("/project");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function applySuggestedOwners(projectId: string, owners: Record<string, string>): Promise<ActionResult> {
  try {
    const { supabase } = await requireApiUser();
    const rows = Object.entries(owners).map(([area, user_id]) => ({
      project_id: z.string().uuid().parse(projectId),
      area: z.enum(QUESTION_AREAS).parse(area),
      user_id: z.string().uuid().parse(user_id),
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from("area_owners").upsert(rows);
    if (error) throw error;
    revalidatePath("/project");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function leaveGroup(projectId: string): Promise<ActionResult> {
  try {
    const { supabase, userId } = await requireApiUser();
    const { data: p } = await supabase.from("projects").select("owner_id").eq("id", projectId).maybeSingle();
    if (p?.owner_id === userId) throw new HttpError(400, "You own this project. Delete it instead, or ask a member to keep their own copy.");
    const { error } = await supabase.from("project_members").delete().eq("project_id", projectId).eq("user_id", userId);
    if (error) throw error;
    (await cookies()).delete(CURRENT_PROJECT_COOKIE);
    revalidatePath("/project");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function removeMember(projectId: string, memberId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireApiUser();
    const { error } = await supabase.from("project_members").delete().eq("project_id", z.string().uuid().parse(projectId)).eq("user_id", z.string().uuid().parse(memberId));
    if (error) throw error;
    revalidatePath("/project");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
