import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Records an admin action. Never throws: a logging failure must not undo the action itself. */
export async function logAdmin(actorId: string, action: string, target?: { type: string; id: string }, details: Record<string, unknown> = {}) {
  try {
    await createAdminClient().from("admin_audit").insert({ actor_id: actorId, action, target_type: target?.type ?? null, target_id: target?.id ?? null, details });
  } catch {
    /* ignore */
  }
}
