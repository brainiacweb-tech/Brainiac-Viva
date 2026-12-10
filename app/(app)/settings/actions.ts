"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({ voice: z.boolean() });

export async function updateVoiceSetting(input: { voice: boolean }) {
  const { voice } = schema.parse(input);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };
  const { data } = await supabase.from("profiles").select("settings").eq("id", user.id).single();
  const settings = { ...((data?.settings as object) ?? {}), voice };
  const { error } = await supabase.from("profiles").update({ settings }).eq("id", user.id);
  revalidatePath("/settings");
  return { ok: !error };
}

/**
 * Deletes the account and everything it owns: documents in storage for projects you own, then the auth user
 * (database rows cascade from the profile). Group projects owned by someone else stay theirs.
 */
export async function deleteAccount(confirmText: string): Promise<{ ok: boolean; error?: string }> {
  if (confirmText.trim().toUpperCase() !== "DELETE") return { ok: false, error: 'Type DELETE to confirm.' };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not signed in." };
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  const { data: owned } = await admin.from("projects").select("id").eq("owner_id", user.id);
  for (const p of owned ?? []) {
    const { data: files } = await admin.storage.from("documents").list(p.id, { limit: 1000 });
    if (files?.length) await admin.storage.from("documents").remove(files.map((f) => `${p.id}/${f.name}`));
  }
  if (owned?.length) await admin.from("projects").delete().in("id", owned.map((p) => p.id));
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { ok: false, error: "Couldn't delete the account. Try again or contact us." };
  await supabase.auth.signOut();
  return { ok: true };
}
