"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { LimitError, rateLimit } from "@/lib/limits";
import { createClient } from "@/lib/supabase/server";

export type AdminLoginState = { error: string } | undefined;

const Input = z.object({ email: z.string().trim().toLowerCase().email().max(200), password: z.string().min(1).max(200) });

/**
 * Email + password sign-in for admins only. Everyone else signs in with Google.
 * A non-admin account that gets the password right is signed straight back out, with the same
 * generic error as a wrong password, so this page never reveals which accounts exist.
 */
export async function adminLogin(_prev: AdminLoginState, form: FormData): Promise<AdminLoginState> {
  const generic = { error: "That email and password don't match an admin account." };
  const parsed = Input.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return generic;

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  try {
    rateLimit(`admin-login:${ip}`, 5);
    rateLimit(`admin-login:${parsed.data.email}`, 5);
  } catch (err) {
    if (err instanceof LimitError) return { error: "Too many attempts. Wait a minute and try again." };
    throw err;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return generic;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  if (profile?.role !== "admin") {
    await supabase.auth.signOut();
    return generic;
  }
  redirect("/admin");
}
