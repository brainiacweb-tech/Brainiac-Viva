import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PanelistAvatar } from "@/components/panel/panelist-avatar";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";

export const metadata: Metadata = { title: "Try the demo" };

export default function DemoPage() {
  return (
    <section className="hall-bg">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <Badge variant="accent">DEMO · read-only guest mode</Badge>
        <h1 className="mt-4 text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight">
          DEMO: A Mobile App for Tracking Flood Alerts in Kumasi
        </h1>
        <p className="mt-3 text-muted-foreground">
          A sample BSc project so you can try Brainiac Viva without signing in. You get one mock defense; nothing is saved.
        </p>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {DEFAULT_PANEL.map((p) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border bg-card p-3">
              <div className="size-11 shrink-0 rounded-full p-[3px]" style={{ background: p.ringVar }}>
                <div className="size-full overflow-hidden rounded-full bg-card">
                  <PanelistAvatar id={p.id} />
                </div>
              </div>
              <div>
                <p className="text-small font-semibold">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.role}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-10 rounded-xl border border-dashed bg-card/60 p-6">
          <p className="font-medium">The guest mock defense is being wired up.</p>
          <p className="mt-1 text-small text-muted-foreground">
            It arrives with the Mock Defense milestone. Meanwhile, sign in to set up your own project.
          </p>
          <Button asChild className="mt-5">
            <Link href="/login">Sign in with Google</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
