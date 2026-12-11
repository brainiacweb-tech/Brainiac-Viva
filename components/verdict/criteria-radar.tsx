"use client";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { CRITERIA, type CriteriaScores } from "@/lib/rubric";

export function CriteriaRadar({ criteria }: { criteria: CriteriaScores }) {
  const data = CRITERIA.map((c) => ({ label: c.label, value: criteria[c.key] }));
  return (
    <figure>
      <div className="h-64 w-full sm:h-72" aria-hidden>
        <ResponsiveContainer>
          <RadarChart data={data} outerRadius="64%" margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
            <PolarGrid stroke="var(--border)" />
            <PolarAngleAxis dataKey="label" tick={WrappedTick} />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Radar dataKey="value" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.3} strokeWidth={2} isAnimationActive={false} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
      {/* Text equivalent of the chart for screen readers and quick scanning */}
      <figcaption>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-small sm:grid-cols-3">
          {data.map((d) => (
            <li key={d.label} className="flex justify-between gap-2 border-b border-dashed py-1">
              <span className="text-muted-foreground">{d.label}</span>
              <span className="font-semibold tabular-nums">{d.value}</span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

interface TickProps {
  x?: number | string;
  y?: number | string;
  cy?: number | string;
  textAnchor?: "start" | "middle" | "end" | "inherit";
  payload?: { value: string };
}

/** Axis label that breaks two-word criteria ("Handling pressure") onto two lines so they fit on a phone. */
function WrappedTick({ x = 0, y = 0, cy: centreY = 0, textAnchor = "middle", payload }: TickProps) {
  const words = (payload?.value ?? "").split(" ");
  const lines = words.length > 1 ? [words[0], words.slice(1).join(" ")] : words;
  const cy = Number(y);
  // Labels above the chart grow upwards, labels below grow downwards, side labels centre on the point.
  const above = cy < Number(centreY) - 1;
  const top = above ? cy - (lines.length - 1) * 13 : cy;
  return (
    <text x={Number(x)} y={top} textAnchor={textAnchor} fill="var(--muted-foreground)" fontSize={11}>
      {lines.map((l, i) => (
        <tspan key={l} x={Number(x)} dy={i === 0 ? 0 : 13}>
          {l}
        </tspan>
      ))}
    </text>
  );
}
