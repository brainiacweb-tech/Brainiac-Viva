import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Permanently deletes a user: storage files and projects they own (for their whole group), then the auth user.
 * Every other row cascades from the profile. Used by "Delete my account" and by admins.
 */
export async function deleteUserCompletely(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: owned } = await admin.from("projects").select("id").eq("owner_id", userId);
  for (const p of owned ?? []) {
    const { data: files } = await admin.storage.from("documents").list(p.id as string, { limit: 1000 });
    if (files?.length) await admin.storage.from("documents").remove(files.map((f) => `${p.id}/${f.name}`));
  }
  if (owned?.length) await admin.from("projects").delete().in("id", owned.map((p) => p.id as string));
  const { error } = await admin.auth.admin.deleteUser(userId);
  return !error;
}
