import type { Metadata } from "next";
import Link from "next/link";
import { Activity, CheckCircle2, Clock, Gavel } from "lucide-react";
import { ago, fmtDate, Stat } from "@/components/admin/bits";
import { SessionControls, StaleSessionsButton } from "@/components/admin/session-controls";
import { PageHeader } from "@/components/shell/page-header";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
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

      <Section>
        <SectionHeader>
          <SectionTitle className="text-body">Recent sessions</SectionTitle>
          <SectionDescription>
            <span className="sr-only">Show:</span>
            <span className="mt-1 flex flex-wrap gap-2">
              {[undefined, "active", "paused", "completed", "abandoned"].map((s) => {
                const on = (status ?? undefined) === s;
                return (
                  <Link
                    key={s ?? "all"}
                    href={s ? `/admin/sessions?status=${s}` : "/admin/sessions"}
                    aria-current={on ? "page" : undefined}
                    className={cn("inline-flex h-9 items-center rounded-full border px-3.5 capitalize", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:text-foreground")}
                  >
                    {s ?? "all"}
                  </Link>
                );
              })}
            </span>
          </SectionDescription>
        </SectionHeader>
        <SectionContent>
          {error ? (
            <p className="text-small text-danger">Couldn&apos;t load sessions.</p>
          ) : !rows?.length ? (
            <p className="text-small text-muted-foreground">No sessions here.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="stack-table w-full text-small md:min-w-[720px]">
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
                        <td data-stack="title" className="py-2.5">
                          <Link href={`/admin/users/${r.user_id}`} className="font-medium underline-offset-2 hover:underline">
                            {p?.full_name ?? p?.email ?? "Unknown"}
                          </Link>
                        </td>
                        <td data-label="Setup" className="py-2.5 capitalize">
                          {r.strictness as string} · {r.length as string} · {r.mode as string}
                        </td>
                        <td data-label="Room" className="py-2.5">{(r.rooms as unknown as { name: string } | null)?.name ?? "–"}</td>
                        <td data-label="Started" className="py-2.5" title={fmtDate(r.started_at as string, true)}>
                          {ago(r.started_at as string)}
                        </td>
                        <td data-label="Status" className="py-2.5">
                          <span className={cn("rounded-full px-2 py-0.5 text-xs capitalize", STATUS_STYLE[r.status as string])}>{r.status as string}</span>
                        </td>
                        <td data-label="Score" className="py-2.5 text-right tabular-nums">{v ? `${v.score} (${v.grade})` : "–"}</td>
                        <td data-stack="actions" className="py-2.5 text-right">{["active", "paused"].includes(r.status as string) && <SessionControls id={r.id as string} />}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SectionContent>
      </Section>
    </>
  );
}
