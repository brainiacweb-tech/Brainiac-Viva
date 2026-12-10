import type { LucideIcon } from "lucide-react";
import { CalendarDays, Check } from "lucide-react";

/** Shared layout for the Privacy and Terms pages: icon header, then icon-led sections. */
export function LegalPage({
  icon: Icon,
  title,
  intro,
  updated,
  children,
}: {
  icon: LucideIcon;
  title: string;
  intro: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="hall-bg">
      <article className="mx-auto max-w-3xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
        <header className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/25">
            <Icon className="size-7" strokeWidth={2} aria-hidden />
          </span>
          <div>
            <h1 className="text-[clamp(1.75rem,4vw,2.25rem)] font-semibold leading-tight">{title}</h1>
            <p className="mt-1.5 inline-flex items-center gap-1.5 text-small text-muted-foreground">
              <CalendarDays className="size-4" aria-hidden />
              Last updated: {updated}
            </p>
          </div>
        </header>
        <p className="mt-6 max-w-2xl leading-relaxed text-muted-foreground">{intro}</p>
        <div className="mt-10 space-y-4">{children}</div>
      </article>
    </div>
  );
}

export function LegalSection({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <section className="flex gap-4 rounded-xl border bg-card p-5 sm:gap-5 sm:p-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent ring-1 ring-accent/25">
        <Icon className="size-5" strokeWidth={2.25} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-title font-semibold">{title}</h2>
        <div className="mt-2 space-y-3 leading-relaxed text-muted-foreground">{children}</div>
      </div>
    </section>
  );
}

export function LegalList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5">
          <Check className="mt-1 size-4 shrink-0 text-success" strokeWidth={2.5} aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
