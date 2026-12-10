"use client";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { CRITERIA, type CriteriaScores } from "@/lib/rubric";

export function CriteriaRadar({ criteria }: { criteria: CriteriaScores }) {
  const data = CRITERIA.map((c) => ({ label: c.label, value: criteria[c.key] }));
  return (
    <figure>
      <div className="h-64 w-full sm:h-72" aria-hidden>
        <ResponsiveContainer>
          <RadarChart data={data} outerRadius="72%">
            <PolarGrid stroke="var(--border)" />
            <PolarAngleAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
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
