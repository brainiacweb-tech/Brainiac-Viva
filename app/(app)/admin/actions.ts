"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, HttpError, requireApiUser, type ActionResult } from "@/lib/api";

const Id = z.string().uuid();

/** Runs as the signed-in admin: RLS and the profile trigger both allow admins, and nobody else. */
async function requireAdminUser() {
  const ctx = await requireApiUser();
  if (ctx.profile.role !== "admin") throw new HttpError(403, "Admins only.");
  return ctx;
}

/** Admin accounts can't be changed from the UI (no locking yourself or another admin out). */
async function assertNotAdmin(supabase: Awaited<ReturnType<typeof requireApiUser>>["supabase"], userId: string) {
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).single();
  if (!data) throw new HttpError(404, "User not found.");
  if (data.role === "admin") throw new HttpError(403, "Admin accounts can't be changed here.");
}

export async function setLecturerStatus(userId: string, status: "approved" | "rejected" | "pending"): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminUser();
    const { error } = await supabase
      .from("profiles")
      .update({ lecturer_status: z.enum(["approved", "rejected", "pending"]).parse(status) })
      .eq("id", Id.parse(userId))
      .eq("role", "lecturer");
    if (error) throw error;
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function setUserRole(userId: string, role: "student" | "lecturer"): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminUser();
    const id = Id.parse(userId);
    await assertNotAdmin(supabase, id);
    const r = z.enum(["student", "lecturer"]).parse(role);
    // An admin moving someone to lecturer vouches for them, so they're approved straight away.
    const { error } = await supabase.from("profiles").update({ role: r, lecturer_status: r === "lecturer" ? "approved" : null }).eq("id", id);
    if (error) throw error;
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function setUserPro(userId: string, isPro: boolean): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminUser();
    const id = Id.parse(userId);
    await assertNotAdmin(supabase, id);
    const { error } = await supabase.from("profiles").update({ is_pro: z.boolean().parse(isPro) }).eq("id", id);
    if (error) throw error;
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

const Inst = z.object({ name: z.string().trim().min(3).max(120), country: z.string().trim().min(2).max(60) });

export async function addInstitution(name: string, country = "Ghana"): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminUser();
    const v = Inst.parse({ name, country });
    const { error } = await supabase.from("institutions").insert(v);
    if (error) throw error.code === "23505" ? new HttpError(409, "That institution is already in the list.") : error;
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function renameInstitution(id: string, name: string, country: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminUser();
    const v = Inst.parse({ name, country });
    const { error } = await supabase.from("institutions").update(v).eq("id", Id.parse(id));
    if (error) throw error.code === "23505" ? new HttpError(409, "Another institution already has that name.") : error;
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function deleteInstitution(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdminUser();
    const { error } = await supabase.from("institutions").delete().eq("id", Id.parse(id));
    if (error) throw error;
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
