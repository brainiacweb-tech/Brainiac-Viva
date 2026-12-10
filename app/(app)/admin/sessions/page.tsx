import type { Metadata } from "next";
import Link from "next/link";
import { Activity, CheckCircle2, Clock, Gavel } from "lucide-react";
import { ago, fmtDate, Stat } from "@/components/admin/bits";
import { SessionControls, StaleSessionsButton } from "@/components/admin/session-controls";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sessions" };
export const dynamic = "force-dynamic";

const STATUS_STYLE: Record<string, string> = {
  active: "bg-accent/20",
  paused: "bg-warning/20",
  completed: "bg-success/15 text-success",
  abandoned: "bg-secondary text-muted-foreground",
};

export default async function AdminSessionsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const admin = createAdminClient();
  let q = admin
    .from("defense_sessions")
    .select("id, user_id, strictness, length, mode, status, started_at, ended_at, room_id, profiles!defense_sessions_user_id_fkey(full_name, email), rooms(name), verdicts(score, grade)")
    .order("started_at", { ascending: false })
    .limit(200);
  if (status && ["active", "paused", "completed", "abandoned"].includes(status)) q = q.eq("status", status);
  const [{ data: rows, error }, { data: all }] = await Promise.all([q, admin.from("defense_sessions").select("status, started_at").limit(50000)]);

  const by = (s: string) => (all ?? []).filter((r) => r.status === s).length;
  const stale = (all ?? []).filter((r) => ["active", "paused"].includes(r.status as string) && Date.now() - new Date(r.started_at as string).getTime() > 6 * 3_600_000).length;

  return (
    <>
      <PageHeader icon={Activity} title="Sessions" description="Every mock defense on the platform: who, how it was set up, and the result. Transcripts stay private.">
        <StaleSessionsButton stale={stale} />
      </PageHeader>
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Gavel} label="All sessions" value={all?.length ?? 0} />
        <Stat icon={Activity} label="In progress" value={by("active") + by("paused")} sub={stale ? `${stale} idle for over 6 hours` : "None stuck"} tone={stale ? "warn" : undefined} />
        <Stat icon={CheckCircle2} label="Completed" value={by("completed")} />
        <Stat icon={Clock} label="Abandoned" value={by("abandoned")} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-body">Recent sessions</CardTitle>
          <CardDescription>
            <span className="mr-2">Show:</span>
            {[undefined, "active", "paused", "completed", "abandoned"].map((s) => (
              <Link key={s ?? "all"} href={s ? `/admin/sessions?status=${s}` : "/admin/sessions"} className={cn("mr-3 inline-block py-1 capitalize underline-offset-2 hover:underline", (status ?? undefined) === s && "font-semibold text-foreground underline")}>
                {s ?? "all"}
              </Link>
            ))}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="text-small text-danger">Couldn&apos;t load sessions.</p>
          ) : !rows?.length ? (
            <p className="text-small text-muted-foreground">No sessions here.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-small">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-2 font-medium">Student</th>
                    <th scope="col" className="py-2 font-medium">Setup</th>
                    <th scope="col" className="py-2 font-medium">Room</th>
                    <th scope="col" className="py-2 font-medium">Started</th>
                    <th scope="col" className="py-2 font-medium">Status</th>
                    <th scope="col" className="py-2 text-right font-medium">Score</th>
                    <th scope="col" className="py-2"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rows.map((r) => {
                    const p = r.profiles as unknown as { full_name: string | null; email: string | null } | null;
                    const v = (r.verdicts as unknown as { score: number; grade: string }[] | null)?.[0];
                    return (
                      <tr key={r.id as string}>
                        <td className="py-2.5">
                          <Link href={`/admin/users/${r.user_id}`} className="font-medium underline-offset-2 hover:underline">
                            {p?.full_name ?? p?.email ?? "Unknown"}
                          </Link>
                        </td>
                        <td className="py-2.5 capitalize">
                          {r.strictness as string} · {r.length as string} · {r.mode as string}
                        </td>
                        <td className="py-2.5">{(r.rooms as unknown as { name: string } | null)?.name ?? "–"}</td>
                        <td className="py-2.5" title={fmtDate(r.started_at as string, true)}>
                          {ago(r.started_at as string)}
                        </td>
                        <td className="py-2.5">
                          <span className={cn("rounded-full px-2 py-0.5 text-xs capitalize", STATUS_STYLE[r.status as string])}>{r.status as string}</span>
                        </td>
                        <td className="py-2.5 text-right tabular-nums">{v ? `${v.score} (${v.grade})` : "–"}</td>
                        <td className="py-2.5 text-right">{["active", "paused"].includes(r.status as string) && <SessionControls id={r.id as string} />}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
