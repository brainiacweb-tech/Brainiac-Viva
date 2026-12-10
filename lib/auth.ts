import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Profile } from "@/lib/types/db";
import { getSettings } from "@/lib/settings";

/** Current user + profile, memoised per request. Null when signed out or Supabase isn't configured. */
export const getCurrentProfile = cache(async (): Promise<{ userId: string; profile: Profile } | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  // getClaims verifies the session JWT locally (asymmetric signing keys), so no round trip to Supabase Auth.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle<Profile>();
  if (!profile) return null;
  return { userId, profile };
});

/** For app pages: must be signed in AND onboarded. */
export async function requireProfile() {
  const current = await getCurrentProfile();
  if (!current) redirect("/login");
  if (current.profile.suspended_at) redirect("/suspended");
  if (current.profile.role !== "admin" && (await getSettings()).maintenance_mode) redirect("/maintenance");
  if (!current.profile.onboarded) redirect("/onboarding");
  return current;
}

export function firstName(p: Pick<Profile, "full_name">) {
  return p.full_name?.split(" ")[0] ?? "there";
}

/** For admin pages: anyone else is sent to their own home. */
export async function requireAdmin() {
  const current = await requireProfile();
  if (current.profile.role !== "admin") redirect("/home");
  return current;
}
