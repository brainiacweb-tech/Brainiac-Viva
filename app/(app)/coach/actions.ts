"use server";
import { z } from "zod";
import { actionError, requireApiUser, type ActionResult } from "@/lib/api";

export async function setFixDone(projectId: string, key: string, done: boolean): Promise<ActionResult> {
  try {
    const { supabase, userId } = await requireApiUser();
    const { error } = await supabase.from("fix_status").upsert({
      project_id: z.string().uuid().parse(projectId),
      item_key: z.string().min(1).max(80).parse(key),
      done,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return { ok: true };
  } catch (err) {
    return actionError(err);
  }
}
