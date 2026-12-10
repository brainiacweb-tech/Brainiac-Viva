import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, CircleHelp, Crown, LogOut, Settings as SettingsIcon } from "lucide-react";
import { AccountData } from "@/components/settings/account-data";
import { PRO_FEATURES, PRO_PRICE_LABEL } from "@/lib/billing";
import { HdVoicesCard } from "@/components/settings/hd-voices-card";
import { SettingsForm } from "@/components/settings/settings-form";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { profile } = await requireProfile();
  return (
    <>
      <PageHeader icon={SettingsIcon} title="Settings" description={profile.email ?? undefined} />
      <div className="max-w-2xl space-y-8">
        <SettingsForm voice={profile.settings?.voice ?? true} />
        <HdVoicesCard />

        <section className="rounded-xl border bg-card p-5">
          <h2 className="flex items-center gap-2 font-medium">
            <Crown className="size-4 text-accent" aria-hidden /> Plan: {profile.is_pro ? "Pro" : "Free"}
          </h2>
          <p className="mt-1 text-small text-muted-foreground">
            {profile.is_pro ? "Unlimited mock defenses and higher daily limits." : "Free includes 1 full mock defense with verdict, plus all coaching."}
          </p>
          {!profile.is_pro && (
            <ul className="mt-3 space-y-1 text-small">
              {PRO_FEATURES.map((f) => (
                <li key={f}>{f}</li>
              ))}
              <li className="pt-1 text-xs text-muted-foreground">Pro: {PRO_PRICE_LABEL}</li>
            </ul>
          )}
        </section>

        <Link href="/guide" className="flex items-center gap-3 rounded-xl border bg-card p-5 transition hover:border-accent">
          <CircleHelp className="size-5 shrink-0 text-accent" aria-hidden />
          <span className="flex-1">
            <span className="block font-medium">How to use Brainiac Viva</span>
            <span className="text-small text-muted-foreground">Step-by-step guide for students and lecturers</span>
          </span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </Link>

        <AccountData />

        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" className="w-full sm:w-auto">
            <LogOut /> Sign out
          </Button>
        </form>
      </div>
    </>
  );
}
