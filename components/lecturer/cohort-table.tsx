"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, ClipboardPen, Download, Eye, EyeOff, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CohortRow } from "@/lib/data/cohort";
import { cn } from "@/lib/utils";

type SortKey = "name" | "readiness" | "last_score" | "sessions";

export function CohortTable({ roomId, rows, roomName }: { roomId: string; rows: CohortRow[]; roomName: string }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "readiness", dir: 1 });
  const [onlyShared, setOnlyShared] = useState(false);

  const shown = useMemo(() => {
    const f = rows.filter((r) => (!onlyShared || r.shared) && `${r.name} ${r.project_title ?? ""}`.toLowerCase().includes(q.toLowerCase()));
    return f.sort((a, b) => {
      const va = a[sort.k];
      const vb = b[sort.k];
      if (va === null) return 1;
      if (vb === null) return -1;
      return (typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
    });
  }, [rows, q, sort, onlyShared]);

  const exportCsv = () => {
    const head = ["Student", "Project", "Group", "Sharing", "Readiness %", "Last score", "Weakest area", "Sessions", "Fixes done"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = shown.map((r) =>
      [r.name, r.project_title, r.group.join("; "), r.shared ? "Yes" : "No", r.readiness, r.last_score, r.weakest, r.shared ? r.sessions : "", r.fixes_total ? `${r.fixes_done}/${r.fixes_total}` : ""].map(esc).join(","),
    );
    const blob = new Blob([[head.map(esc).join(","), ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${roomName.replace(/[^\w-]+/g, "_")}_cohort.csv`;
    a.click();
  };

  const th = (k: SortKey, label: string) => (
    <th scope="col" className="px-3 py-2 text-left font-medium">
      <button type="button" className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : 1 }))} aria-label={`Sort by ${label}`}>
        {label} <ArrowUpDown className="size-3.5" aria-hidden />
      </button>
    </th>
  );

  if (!rows.length) return <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">No students yet. Share the join code with your cohort.</p>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search students or projects" className="pl-9" aria-label="Search" />
        </div>
        <Button variant={onlyShared ? "default" : "outline"} size="sm" onClick={() => setOnlyShared(!onlyShared)} aria-pressed={onlyShared}>
          <Eye /> Sharing only
        </Button>
        <Button variant="outline" size="sm" onClick={exportCsv}>
          <Download /> Export CSV
        </Button>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[720px] text-small">
          <thead className="bg-secondary/60 text-muted-foreground">
            <tr>
              {th("name", "Student / group")}
              {th("readiness", "Readiness")}
              {th("last_score", "Last score")}
              <th scope="col" className="px-3 py-2 text-left font-medium">
                Weakest area
              </th>
              {th("sessions", "Sessions")}
              <th scope="col" className="px-3 py-2 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((r) => (
              <tr key={r.user_id} className="bg-card">
                <td className="px-3 py-2.5">
                  <p className="font-medium">{r.name}</p>
                  <p className="line-clamp-1 text-xs text-muted-foreground">{r.project_title ?? "No project linked"}</p>
                  {r.group.length > 1 && <p className="text-xs text-muted-foreground">Group: {r.group.join(", ")}</p>}
                </td>
                {r.shared ? (
                  <>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                          <div className={cn("h-full rounded-full", (r.readiness ?? 0) >= 70 ? "bg-success" : "bg-accent")} style={{ width: `${r.readiness ?? 0}%` }} />
                        </div>
                        <span className="tabular-nums">{r.readiness}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{r.last_score ?? "–"}</td>
                    <td className="px-3 py-2.5">{r.weakest ?? "–"}</td>
                    <td className="px-3 py-2.5 tabular-nums">{r.sessions}</td>
                  </>
                ) : (
                  <td colSpan={4} className="px-3 py-2.5 text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <EyeOff className="size-4" aria-hidden /> Not sharing scores
                    </span>
                  </td>
                )}
                <td className="px-3 py-2.5 text-right">
                  {r.project_id && (
                    <div className="flex justify-end gap-1">
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/lecturer/rooms/${roomId}/students/${r.project_id}`}>View</Link>
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/lecturer/rooms/${roomId}/grade/${r.project_id}`}>
                          <ClipboardPen /> Live grade
                        </Link>
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
