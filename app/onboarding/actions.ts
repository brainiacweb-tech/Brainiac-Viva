"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/settings";
import { safeNext } from "@/lib/safe-redirect";

const schema = z
  .object({
    role: z.enum(["student", "lecturer"]),
    institutionId: z
      .string()
      .optional()
      .transform((v) => (v && z.string().uuid().safeParse(v).success ? v : "")),
    institutionOther: z.string().trim().max(120).optional(),
    department: z.string().trim().min(2, "Tell us your department").max(120),
    programme: z.string().trim().max(120).optional(),
    level: z.enum(["BSc", "HND", "MSc", "MPhil", "Other"]).optional(),
    next: z.string().optional(),
  })
  .refine((v) => v.institutionId || v.institutionOther, { message: "Choose your institution", path: ["institutionId"] });

export type OnboardingState = { error?: string } | undefined;

export async function completeOnboarding(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check the form" };
  const v = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  if (v.role === "lecturer" && !(await getSettings()).lecturer_signups) {
    return { error: "Lecturer sign-ups are closed right now. Join as a student, or contact the Brainiac Viva team." };
  }

  let institutionId = v.institutionId || null;
  if (!institutionId && v.institutionOther) {
    // Match an existing institution by name; otherwise keep the typed name in settings for an admin to add later.
    const { data: existing } = await supabase.from("institutions").select("id").ilike("name", v.institutionOther).maybeSingle();
    institutionId = existing?.id ?? null;
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      role: v.role,
      institution_id: institutionId,
      department: v.department,
      programme: v.role === "student" ? v.programme || null : null,
      level: v.role === "student" ? v.level ?? null : null,
      settings: institutionId ? {} : { institution_other: v.institutionOther },
      onboarded: true,
    })
    .eq("id", user.id);

  if (error) return { error: "We couldn't save that. Please try again." };
  redirect(safeNext(v.next));
}
