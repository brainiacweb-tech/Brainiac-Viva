"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { deleteUserCompletely } from "@/lib/account";
import { actionError, HttpError, requireApiUser, type ActionResult } from "@/lib/api";
import { logAdmin } from "@/lib/audit";
import { SETTINGS_TAG } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";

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
    const { supabase, userId: adminId } = await requireAdminUser();
    const { error } = await supabase
      .from("profiles")
      .update({ lecturer_status: z.enum(["approved", "rejected", "pending"]).parse(status) })
      .eq("id", Id.parse(userId))
      .eq("role", "lecturer");
    if (error) throw error;
    await logAdmin(adminId, `lecturer.${status}`, { type: "user", id: userId });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function setUserRole(userId: string, role: "student" | "lecturer"): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const id = Id.parse(userId);
    await assertNotAdmin(supabase, id);
    const r = z.enum(["student", "lecturer"]).parse(role);
    // An admin moving someone to lecturer vouches for them, so they're approved straight away.
    const { error } = await supabase.from("profiles").update({ role: r, lecturer_status: r === "lecturer" ? "approved" : null }).eq("id", id);
    if (error) throw error;
    await logAdmin(adminId, "user.role", { type: "user", id }, { role: r });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function setUserPro(userId: string, isPro: boolean): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const id = Id.parse(userId);
    await assertNotAdmin(supabase, id);
    const { error } = await supabase.from("profiles").update({ is_pro: z.boolean().parse(isPro) }).eq("id", id);
    if (error) throw error;
    await logAdmin(adminId, isPro ? "user.pro_on" : "user.pro_off", { type: "user", id });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

const Inst = z.object({ name: z.string().trim().min(3).max(120), country: z.string().trim().min(2).max(60) });

export async function addInstitution(name: string, country = "Ghana"): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const v = Inst.parse({ name, country });
    const { error } = await supabase.from("institutions").insert(v);
    if (error) throw error.code === "23505" ? new HttpError(409, "That institution is already in the list.") : error;
    await logAdmin(adminId, "institution.add", undefined, { name: v.name });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function renameInstitution(id: string, name: string, country: string): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const v = Inst.parse({ name, country });
    const { error } = await supabase.from("institutions").update(v).eq("id", Id.parse(id));
    if (error) throw error.code === "23505" ? new HttpError(409, "Another institution already has that name.") : error;
    await logAdmin(adminId, "institution.rename", { type: "institution", id }, { name: v.name });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function deleteInstitution(id: string): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const { error } = await supabase.from("institutions").delete().eq("id", Id.parse(id));
    if (error) throw error;
    await logAdmin(adminId, "institution.delete", { type: "institution", id }, {});
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

// ---------- Suspensions and deletion ----------

const Reason = z.string().trim().max(300).optional();

export async function suspendUser(userId: string, reason?: string): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const id = Id.parse(userId);
    await assertNotAdmin(supabase, id);
    const why = Reason.parse(reason) || null;
    const { error } = await supabase.from("profiles").update({ suspended_at: new Date().toISOString(), suspended_reason: why }).eq("id", id);
    if (error) throw error;
    // Ban in Supabase Auth too, so their session can't be refreshed.
    await createAdminClient().auth.admin.updateUserById(id, { ban_duration: "876000h" });
    await logAdmin(adminId, "user.suspend", { type: "user", id }, { reason: why });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function unsuspendUser(userId: string): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const id = Id.parse(userId);
    const { error } = await supabase.from("profiles").update({ suspended_at: null, suspended_reason: null }).eq("id", id);
    if (error) throw error;
    await createAdminClient().auth.admin.updateUserById(id, { ban_duration: "none" });
    await logAdmin(adminId, "user.unsuspend", { type: "user", id });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

/** Permanent. The admin must type the user's email to confirm. */
export async function deleteUserAsAdmin(userId: string, confirmEmail: string): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const id = Id.parse(userId);
    await assertNotAdmin(supabase, id);
    const { data: target } = await supabase.from("profiles").select("email").eq("id", id).single();
    if (!target?.email || target.email.toLowerCase() !== confirmEmail.trim().toLowerCase()) throw new HttpError(400, "Type the user's email exactly to confirm.");
    if (!(await deleteUserCompletely(id))) throw new HttpError(500, "Couldn't delete that account. Try again.");
    await logAdmin(adminId, "user.delete", { type: "user", id }, { email: target.email });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

const BulkOp = z.enum(["pro_on", "pro_off", "approve", "reject", "suspend", "unsuspend"]);

/** Applies one operation to many users. Admin accounts are always skipped. */
export async function bulkUsers(userIds: string[], op: z.infer<typeof BulkOp>): Promise<ActionResult & { changed?: number }> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const ids = z.array(Id).min(1).max(500).parse(userIds);
    const o = BulkOp.parse(op);
    const { data: targets } = await supabase.from("profiles").select("id, role").in("id", ids).neq("role", "admin");
    let list = (targets ?? []).map((t) => t.id as string);
    if (o === "approve" || o === "reject") list = (targets ?? []).filter((t) => t.role === "lecturer").map((t) => t.id as string);
    if (list.length === 0) return { ok: true, changed: 0 };
    const now = new Date().toISOString();
    const patch =
      o === "pro_on" ? { is_pro: true }
      : o === "pro_off" ? { is_pro: false }
      : o === "approve" ? { lecturer_status: "approved" }
      : o === "reject" ? { lecturer_status: "rejected" }
      : o === "suspend" ? { suspended_at: now, suspended_reason: "Suspended by an administrator." }
      : { suspended_at: null, suspended_reason: null };
    const { error } = await supabase.from("profiles").update(patch).in("id", list);
    if (error) throw error;
    if (o === "suspend" || o === "unsuspend") {
      const admin = createAdminClient();
      await Promise.all(list.map((id) => admin.auth.admin.updateUserById(id, { ban_duration: o === "suspend" ? "876000h" : "none" })));
    }
    await logAdmin(adminId, `bulk.${o}`, undefined, { count: list.length, ids: list.slice(0, 50) });
    revalidatePath("/admin", "layout");
    return { ok: true, changed: list.length };
  } catch (err) {
    return actionError(err);
  }
}

// ---------- Platform settings ----------

const SettingsPatch = z
  .object({
    maintenance_mode: z.boolean(),
    maintenance_message: z.string().trim().min(5).max(300),
    ai_enabled: z.boolean(),
    demo_enabled: z.boolean(),
    lecturer_signups: z.boolean(),
    free_defenses: z.number().int().min(0).max(50),
    cap_multiplier: z.number().min(0.1).max(20),
  })
  .partial();

export async function saveSettings(patch: z.infer<typeof SettingsPatch>): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const v = SettingsPatch.parse(patch);
    const rows = Object.entries(v).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString(), updated_by: adminId }));
    if (rows.length === 0) return { ok: true };
    const { error } = await supabase.from("app_settings").upsert(rows);
    if (error) throw error;
    await logAdmin(adminId, "settings.update", undefined, v);
    revalidateTag(SETTINGS_TAG);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

// ---------- Announcements ----------

const Announcement = z.object({
  title: z.string().trim().min(3).max(120),
  body: z.string().trim().max(600).default(""),
  tone: z.enum(["info", "success", "warning"]),
  audience: z.enum(["all", "students", "lecturers"]),
  endsAt: z.string().datetime().nullable().optional(),
});

export async function createAnnouncement(input: z.input<typeof Announcement>): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const v = Announcement.parse(input);
    const { data, error } = await supabase
      .from("announcements")
      .insert({ title: v.title, body: v.body, tone: v.tone, audience: v.audience, ends_at: v.endsAt ?? null, created_by: adminId })
      .select("id")
      .single();
    if (error) throw error;
    await logAdmin(adminId, "announcement.create", { type: "announcement", id: data.id as string }, { title: v.title, audience: v.audience });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function setAnnouncementActive(id: string, active: boolean): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const { error } = await supabase.from("announcements").update({ active: z.boolean().parse(active) }).eq("id", Id.parse(id));
    if (error) throw error;
    await logAdmin(adminId, active ? "announcement.show" : "announcement.hide", { type: "announcement", id });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

export async function deleteAnnouncement(id: string): Promise<ActionResult> {
  try {
    const { supabase, userId: adminId } = await requireAdminUser();
    const { error } = await supabase.from("announcements").delete().eq("id", Id.parse(id));
    if (error) throw error;
    await logAdmin(adminId, "announcement.delete", { type: "announcement", id });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

// ---------- Rooms and sessions ----------

export async function deleteRoomAsAdmin(roomId: string): Promise<ActionResult> {
  try {
    const { userId: adminId } = await requireAdminUser();
    const id = Id.parse(roomId);
    const admin = createAdminClient();
    const { data: room } = await admin.from("rooms").select("name").eq("id", id).maybeSingle();
    if (!room) throw new HttpError(404, "Room not found.");
    const { error } = await admin.from("rooms").delete().eq("id", id);
    if (error) throw error;
    await logAdmin(adminId, "room.delete", { type: "room", id }, { name: room.name });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}

/** Marks active or paused sessions with no activity for `hours` as abandoned. */
export async function closeStaleSessions(hours = 6): Promise<ActionResult & { changed?: number }> {
  try {
    const { userId: adminId } = await requireAdminUser();
    const h = z.number().int().min(1).max(720).parse(hours);
    const cutoff = new Date(Date.now() - h * 3_600_000).toISOString();
    const { data, error } = await createAdminClient()
      .from("defense_sessions")
      .update({ status: "abandoned", ended_at: new Date().toISOString() })
      .in("status", ["active", "paused"])
      .lt("started_at", cutoff)
      .select("id");
    if (error) throw error;
    await logAdmin(adminId, "sessions.close_stale", undefined, { hours: h, count: data?.length ?? 0 });
    revalidatePath("/admin", "layout");
    return { ok: true, changed: data?.length ?? 0 };
  } catch (err) {
    return actionError(err);
  }
}

export async function abandonSession(sessionId: string): Promise<ActionResult> {
  try {
    const { userId: adminId } = await requireAdminUser();
    const id = Id.parse(sessionId);
    const { error } = await createAdminClient().from("defense_sessions").update({ status: "abandoned", ended_at: new Date().toISOString() }).eq("id", id).in("status", ["active", "paused"]);
    if (error) throw error;
    await logAdmin(adminId, "session.abandon", { type: "session", id });
    revalidatePath("/admin", "layout");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
