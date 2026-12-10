import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Wrench } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { getCurrentProfile } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Under maintenance", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function MaintenancePage() {
  const [settings, current] = await Promise.all([getSettings(), getCurrentProfile()]);
  if (!settings.maintenance_mode || current?.profile.role === "admin") redirect(current ? "/home" : "/");
  return (
    <main id="main" className="hall-bg flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md text-center">
        <Logo className="mb-10 justify-center" />
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-accent/15 text-accent">
          <Wrench className="size-7" aria-hidden />
        </div>
        <h1 className="text-[1.75rem] font-semibold leading-tight">We&apos;ll be right back</h1>
        <p className="mt-3 text-muted-foreground">{settings.maintenance_message}</p>
        <p className="mt-6 text-small text-muted-foreground">Your projects and scores are safe. Chale, breathe.</p>
      </div>
    </main>
  );
}
