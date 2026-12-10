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
