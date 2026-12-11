import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { ShieldCheck } from "lucide-react";
import { GoogleButton } from "@/components/auth/google-button";
import { InAppBrowserNotice } from "@/components/auth/in-app-browser-notice";
import { Logo } from "@/components/brand/logo";
import { PanelistAvatar } from "@/components/panel/panelist-avatar";
import { isSupabaseConfigured } from "@/lib/env";
import { inAppBrowser } from "@/lib/in-app-browser";
import { safeNext } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  cancelled: "Sign-in was cancelled. No wahala — tap the button when you're ready.",
  failed: "Google sign-in didn't go through. Please try again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const error = sp.error ? (ERRORS[sp.error] ?? ERRORS.failed) : null;
  const configured = isSupabaseConfigured();
  const browser = inAppBrowser((await headers()).get("user-agent"));

  return (
    <main id="main" className="hall-bg flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <Logo className="mb-10" />
        <div className="mb-6 flex -space-x-3" aria-hidden>
          {(["mensah", "owusu", "asante"] as const).map((id) => (
            <div key={id} className="size-12 overflow-hidden rounded-full border-2 border-background shadow">
              <PanelistAvatar id={id} />
            </div>
          ))}
        </div>
        <h1 className="text-[1.75rem] font-semibold leading-tight">The panel is waiting.</h1>
        <p className="mt-2 text-muted-foreground">
          Sign in to upload your project, get coached, and rehearse your defense.
        </p>

        {error && (
          <div role="alert" className="mt-6 rounded-lg border border-danger/30 bg-danger/8 px-4 py-3 text-small text-danger">
            {error}
          </div>
        )}

        {configured && browser.inApp && <InAppBrowserNotice android={browser.android} />}

        <div className="mt-8">
          {configured ? (
            <GoogleButton next={next} />
          ) : (
            <p className="rounded-lg border bg-card p-4 text-small text-muted-foreground">
              Sign-in isn&apos;t configured yet. Add your Supabase keys to <code>.env.local</code> (see README).
            </p>
          )}
        </div>
        <p className="mt-4 text-center text-small text-muted-foreground">
          Any Google account works — personal Gmail or your school account.
        </p>

        <div className="mt-10 flex items-start gap-3 rounded-lg bg-secondary/60 p-4 text-small text-secondary-foreground">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
          <p>
            Your documents are private to you and your group. Delete anytime.{" "}
            <Link href="/privacy" className="font-medium text-primary underline-offset-4 hover:underline">
              Privacy
            </Link>
          </p>
        </div>

        <p className="mt-8 text-center text-small">
          Just looking?{" "}
          <Link href="/demo" className="font-medium text-primary underline-offset-4 hover:underline">
            Try the demo without signing in
          </Link>
        </p>
      </div>
    </main>
  );
}
