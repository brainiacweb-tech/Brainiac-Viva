import { readinessLabel } from "@/lib/scoring";
import { cn } from "@/lib/utils";

export function ReadinessMeter({ value, size = "md" }: { value: number; size?: "md" | "lg" }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div className={cn("relative grid place-items-center", size === "lg" ? "size-44" : "size-36")} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label="Readiness">
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="8" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={value >= 80 ? "var(--success)" : "var(--accent)"}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          className="transition-[stroke-dashoffset] duration-1000"
        />
      </svg>
      <div className="text-center">
        <p className="font-display text-4xl font-semibold tabular-nums">{value}%</p>
        <p className="text-xs text-muted-foreground">{readinessLabel(value)}</p>
      </div>
    </div>
  );
}
