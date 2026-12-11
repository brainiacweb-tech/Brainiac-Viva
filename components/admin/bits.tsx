import type { LucideIcon } from "lucide-react";
import { Section, SectionContent, SectionHeader, SectionTitle } from "@/components/ui/section";
import { cn } from "@/lib/utils";

/** Small labelled number used across the admin pages. */
export function Stat({ label, value, sub, icon: Icon, tone }: { label: string; value: string | number; sub?: string; icon?: LucideIcon; tone?: "good" | "bad" | "warn" }) {
  return (
    <Section className="pt-3">
      <SectionContent className="space-y-1">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {Icon && <Icon className="size-3.5" aria-hidden />}
          {label}
        </p>
        <p className={cn("font-display text-title font-semibold tabular-nums", tone === "good" && "text-success", tone === "bad" && "text-danger", tone === "warn" && "text-warning")}>{value}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </SectionContent>
    </Section>
  );
}

/** Horizontal bars with labels and values, readable by screen readers as a plain list. */
export function BarList({ title, rows, format = (n) => String(n), empty = "Nothing yet." }: { title: string; rows: { label: string; value: number }[]; format?: (n: number) => string; empty?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Section>
      <SectionHeader>
        <SectionTitle className="text-body">{title}</SectionTitle>
      </SectionHeader>
      <SectionContent>
        {rows.length === 0 ? (
          <p className="text-small text-muted-foreground">{empty}</p>
        ) : (
          <ul className="space-y-2.5">
            {rows.map((r) => (
              <li key={r.label} className="text-small">
                <div className="mb-1 flex justify-between gap-3">
                  <span className="min-w-0 break-words">{r.label}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">{format(r.value)}</span>
                </div>
                <div className="h-2 rounded-full bg-secondary" aria-hidden>
                  <div className="h-2 rounded-full bg-accent" style={{ width: `${Math.max(2, (100 * r.value) / max)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionContent>
    </Section>
  );
}

export const fmtDate = (iso: string | null | undefined, withTime = false) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) })
    : "–";

export function ago(iso: string | null | undefined) {
  if (!iso) return "never";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
