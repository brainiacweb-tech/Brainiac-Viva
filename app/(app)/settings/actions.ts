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
  const { deleteUserCompletely } = await import("@/lib/account");
  if (!(await deleteUserCompletely(user.id))) return { ok: false, error: "Couldn't delete the account. Try again or contact us." };
  await supabase.auth.signOut();
  return { ok: true };
}
