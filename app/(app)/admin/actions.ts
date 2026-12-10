"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actionError, HttpError, requireApiUser, type ActionResult } from "@/lib/api";

/** Admin-only: approve or reject a lecturer. Runs as the admin user, so the profile trigger allows it. */
export async function setLecturerStatus(userId: string, status: "approved" | "rejected"): Promise<ActionResult> {
  try {
    const { supabase, profile } = await requireApiUser();
    if (profile.role !== "admin") throw new HttpError(403, "Admins only.");
    const { error } = await supabase
      .from("profiles")
      .update({ lecturer_status: z.enum(["approved", "rejected"]).parse(status) })
      .eq("id", z.string().uuid().parse(userId))
      .eq("role", "lecturer");
    if (error) throw error;
    revalidatePath("/admin");
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
