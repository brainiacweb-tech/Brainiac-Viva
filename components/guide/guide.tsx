import type { LucideIcon } from "lucide-react";
import { Lightbulb } from "lucide-react";

/** One numbered step of the user guide: an icon, a title, then short instructions. */
export function GuideStep({ n, icon: Icon, title, children }: { n: number; icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <li className="relative flex gap-4 rounded-xl border bg-card p-5">
      <div className="flex shrink-0 flex-col items-center gap-2">
        <span className="grid size-10 place-items-center rounded-xl bg-accent/15 text-accent">
          <Icon className="size-5" aria-hidden />
        </span>
        <span className="text-xs font-semibold tabular-nums text-muted-foreground" aria-hidden>
          {String(n).padStart(2, "0")}
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold leading-snug">
          <span className="sr-only">Step {n}: </span>
          {title}
        </h3>
        <div className="mt-2 space-y-2 text-small leading-relaxed text-muted-foreground [&_b]:font-semibold [&_b]:text-foreground [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
        </div>
      </div>
    </li>
  );
}

export function GuideTip({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex gap-2 rounded-lg bg-accent/10 p-3 text-small text-foreground">
      <Lightbulb className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function GuideSection({
  id,
  icon: Icon,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: string;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-24">
      <div className="flex items-center gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/25">
          <Icon className="size-6" aria-hidden />
        </span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">{eyebrow}</p>
          <h2 id={`${id}-title`} className="text-2xl font-semibold leading-tight">
            {title}
          </h2>
        </div>
      </div>
      <p className="mt-3 max-w-2xl text-muted-foreground">{intro}</p>
      <ol className="mt-6 space-y-3">{children}</ol>
    </section>
  );
}
