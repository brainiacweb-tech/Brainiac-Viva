import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { SettingsForm } from "@/components/settings/settings-form";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { profile } = await requireProfile();
  return (
    <>
      <PageHeader title="Settings" description={profile.email ?? undefined} />
      <div className="max-w-2xl space-y-8">
        <SettingsForm voice={profile.settings?.voice ?? true} />

        <section className="rounded-xl border bg-card p-5">
          <h2 className="font-medium">Your data</h2>
          <p className="mt-1 text-small text-muted-foreground">
            Export everything or delete your account and all documents. (Arriving with the polish milestone.)
          </p>
        </section>

        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" className="w-full sm:w-auto">
            <LogOut /> Sign out
          </Button>
        </form>
      </div>
    </>
  );
}
