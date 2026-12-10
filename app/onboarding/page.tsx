import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";
import { getCurrentProfile } from "@/lib/auth";
import { safeNext } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import type { Institution } from "@/lib/types/db";

export const metadata: Metadata = { title: "Welcome" };
export const dynamic = "force-dynamic";

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const current = await getCurrentProfile();
  if (!current) redirect("/login");
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (current.profile.onboarded) redirect(next);

  const supabase = await createClient();
  const { data: institutions } = await supabase.from("institutions").select("id,name,country").order("name").returns<Institution[]>();

  return (
    <OnboardingFlow
      name={current.profile.full_name?.split(" ")[0] ?? "there"}
      avatar={current.profile.avatar_url_google}
      institutions={institutions ?? []}
      next={next}
    />
  );
}
