import type { Metadata } from "next";
import Link from "next/link";
import { Gavel, Info, LogIn } from "lucide-react";
import { PanelistAvatar } from "@/components/panel/panelist-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HdVoicesCard } from "@/components/settings/hd-voices-card";
import { loadDemoProject } from "@/lib/data/demo";
import { getSettings } from "@/lib/settings";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";

export const metadata: Metadata = { title: "Try the demo" };
export const dynamic = "force-dynamic";

export default async function DemoPage() {
  const [demo, settings] = await Promise.all([loadDemoProject(), getSettings()]);
  const a = demo?.ctxProject.analysis;
  return (
    <section className="hall-bg">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <Badge variant="accent">DEMO · guest mode · nothing is saved</Badge>
        <h1 className="mt-4 text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight">{demo?.ctxProject.title ?? "DEMO: A Mobile App for Tracking Flood Alerts in Kumasi"}</h1>
        <p className="mt-3 text-muted-foreground">
          A fictional BSc project so you can face the panel without signing in. Pretend it&apos;s yours: you get one Quick mock defense (5 questions) and a verdict.
        </p>

        {a && (
          <div className="mt-6 rounded-xl border bg-card p-5">
            <p className="flex items-center gap-2 text-small font-semibold">
              <Info className="size-4 text-primary" aria-hidden /> The project in 5 lines
            </p>
            <ul className="mt-3 space-y-1.5 text-small text-muted-foreground">
              {a.summary.map((l, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                  {l}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {DEFAULT_PANEL.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
              <div className="size-11 shrink-0 rounded-full p-[3px]" style={{ background: p.ringVar }}>
                <div className="size-full overflow-hidden rounded-full bg-card">
                  <PanelistAvatar id={p.id} title={p.name} />
                </div>
              </div>
              <div>
                <p className="text-small font-semibold">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.role}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6">
          <HdVoicesCard compact />
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {!settings.demo_enabled ? (
            <p className="rounded-lg border border-dashed p-4 text-small text-muted-foreground">The guest demo is paused right now. Sign in with Google to practise with your own project.</p>
          ) : demo ? (
            <Button asChild size="lg">
              <Link href="/demo/live">
                <Gavel /> Start the demo defense
              </Link>
            </Button>
          ) : (
            <p className="rounded-lg border border-dashed p-4 text-small text-muted-foreground">The demo project hasn&apos;t been seeded on this server yet (run npm run seed:demo).</p>
          )}
          <Button asChild size="lg" variant="outline">
            <Link href="/login">
              <LogIn /> Use my own project
            </Link>
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Tip: turn your sound on. Each panelist has their own voice. Captions are always shown.</p>
      </div>
    </section>
  );
}
