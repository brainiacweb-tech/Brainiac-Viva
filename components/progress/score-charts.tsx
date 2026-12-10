"use client";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CRITERIA } from "@/lib/rubric";
import { cn } from "@/lib/utils";

type Point = { date: string; score: number } & Partial<Record<(typeof CRITERIA)[number]["key"], number>>;

// Distinct, accessible series colours that work on both themes.
const SERIES = ["#F2A900", "#4F9DDE", "#3FB68B", "#C86DD7", "#E8705B", "#9AA0A6"];

export function ScoreCharts({ points }: { points: Point[] }) {
  const [view, setView] = useState<"overall" | "criteria">("overall");
  const data = points.map((p, i) => ({ ...p, label: `#${i + 1} · ${new Date(p.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` }));
  return (
    <div>
      <div className="mb-3 inline-flex rounded-lg border p-1" role="tablist" aria-label="Chart view">
        {(["overall", "criteria"] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cn("h-9 rounded-md px-3 text-small", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {v === "overall" ? "Overall score" : "By criterion"}
          </button>
        ))}
      </div>
      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis domain={[0, 100]} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" }} />
            {view === "overall" ? (
              <Line dataKey="score" name="Score" stroke="var(--accent)" strokeWidth={3} dot={{ r: 4 }} isAnimationActive={false} />
            ) : (
              CRITERIA.map((c, i) => <Line key={c.key} dataKey={c.key} name={c.label} stroke={SERIES[i]} strokeWidth={2} dot={false} isAnimationActive={false} />)
            )}
            {view === "criteria" && <Legend wrapperStyle={{ fontSize: 12 }} />}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
