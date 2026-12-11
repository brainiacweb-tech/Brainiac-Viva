import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban, Bot, Crown, Gavel, School, UserRound } from "lucide-react";
import { ago, fmtDate, Stat } from "@/components/admin/bits";
import { UserActions } from "@/components/admin/user-actions";
import { PageHeader } from "@/components/shell/page-header";
import { Alert } from "@/components/ui/alert";
import { Section, SectionContent, SectionHeader, SectionTitle } from "@/components/ui/section";
import { costUsd } from "@/lib/ai/client";
import { requireAdmin } from "@/lib/auth";
import { kindLabel, money } from "@/lib/data/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "User" };
export const dynamic = "force-dynamic";

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId: me } = await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const admin = createAdminClient();

  const { data: p } = await admin
    .from("profiles")
    .select("id, full_name, email, role, lecturer_status, is_pro, onboarded, department, programme, level, created_at, suspended_at, suspended_reason, avatar_url, avatar_url_google, settings, institutions(name)")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();

  const [{ data: authUser }, { data: owned }, { data: memberships }, { data: sessions }, { data: usage }, { data: rooms }, { data: joined }, { data: audit }] = await Promise.all([
    admin.auth.admin.getUserById(id),
    admin.from("projects").select("id, created_at, status").eq("owner_id", id),
    admin.from("project_members").select("project_id").eq("user_id", id),
    admin.from("defense_sessions").select("id, strictness, length, mode, status, started_at, ended_at, verdicts(score, grade)").eq("user_id", id).order("started_at", { ascending: false }).limit(25),
    admin.from("usage_log").select("kind, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, created_at").eq("user_id", id).order("created_at", { ascending: false }).limit(5000),
    admin.from("rooms").select("id, name, created_at").eq("lecturer_id", id),
    admin.from("room_members").select("joined_at, share_scores, rooms(id, name)").eq("user_id", id),
    admin.from("admin_audit").select("id, action, created_at, details, actor_id").eq("target_id", id).order("created_at", { ascending: false }).limit(20),
  ]);

  const verdictScores = (sessions ?? []).flatMap((s) => ((s.verdicts as unknown as { score: number }[] | null) ?? []).map((v) => v.score));
  const avg = verdictScores.length ? Math.round(verdictScores.reduce((a, b) => a + b, 0) / verdictScores.length) : null;
  let aiCost = 0;
  const byKind = new Map<string, number>();
  for (const u of usage ?? []) {
    const c = costUsd(u.model as string, u.input_tokens as number, u.output_tokens as number, u.cache_read_tokens as number, u.cache_write_tokens as number);
    aiCost += c;
    byKind.set(u.kind as string, (byKind.get(u.kind as string) ?? 0) + 1);
  }
  const lastActive = [usage?.[0]?.created_at, sessions?.[0]?.started_at, authUser?.user?.last_sign_in_at].filter(Boolean).sort().at(-1) as string | undefined;
  const name = (p.full_name as string | null) ?? "Unnamed";
  const provider = (authUser?.user?.app_metadata?.provider as string | undefined) ?? "unknown";
  const typedInstitution = (p.settings as { institution_other?: string } | null)?.institution_other;

  return (
    <>
      <Link href="/admin/users" className="mb-4 inline-flex h-10 items-center gap-1.5 text-small text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> All users
      </Link>
      <PageHeader icon={UserRound} title={name} description={`${p.email ?? "No email"} · joined ${fmtDate(p.created_at as string)} · signs in with ${provider === "google" ? "Google" : provider === "email" ? "email and password" : provider}`} />

      {p.suspended_at && (
        <Alert tone="error" className="mb-5">
          Suspended {fmtDate(p.suspended_at as string, true)}.{p.suspended_reason ? ` Reason: ${p.suspended_reason}` : ""} They can&apos;t sign in or use the app.
        </Alert>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={UserRound} label="Role" value={p.role ? String(p.role).replace(/^./, (c) => c.toUpperCase()) : "Onboarding"} sub={p.role === "lecturer" ? `Lecturer ${p.lecturer_status ?? "pending"}` : p.onboarded ? "Onboarded" : "Hasn't finished onboarding"} />
        <Stat icon={Crown} label="Plan" value={p.role === "admin" ? "Admin" : p.is_pro ? "Pro" : "Free"} />
        <Stat icon={Gavel} label="Mock defenses" value={sessions?.length ?? 0} sub={avg !== null ? `Average score ${avg}, best ${Math.max(...verdictScores)}` : "No verdicts yet"} />
        <Stat icon={Bot} label="AI cost (all time)" value={money(aiCost)} sub={`${usage?.length ?? 0} AI calls · active ${ago(lastActive)}`} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          <Section>
            <SectionHeader>
              <SectionTitle className="text-body">Profile</SectionTitle>
            </SectionHeader>
            <SectionContent>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-small sm:grid-cols-2">
                <Row k="Institution" v={(p.institutions as unknown as { name: string } | null)?.name ?? (typedInstitution ? `${typedInstitution} (typed in)` : "–")} />
                <Row k="Department" v={(p.department as string | null) ?? "–"} />
                <Row k="Programme" v={(p.programme as string | null) ?? "–"} />
                <Row k="Level" v={(p.level as string | null) ?? "–"} />
                <Row k="Last sign-in" v={fmtDate(authUser?.user?.last_sign_in_at, true)} />
                <Row k="Projects" v={`${owned?.length ?? 0} owned, ${Math.max(0, (memberships?.length ?? 0) - (owned?.length ?? 0))} as group member`} />
              </dl>
            </SectionContent>
          </Section>

          <Section>
            <SectionHeader>
              <SectionTitle className="text-body">Mock defenses</SectionTitle>
            </SectionHeader>
            <SectionContent>
              {!sessions?.length ? (
                <p className="text-small text-muted-foreground">No mock defenses yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="stack-table w-full text-small md:min-w-[480px]">
                    <thead className="text-left text-muted-foreground">
                      <tr>
                        <th scope="col" className="py-1.5 font-medium">Started</th>
                        <th scope="col" className="py-1.5 font-medium">Setup</th>
                        <th scope="col" className="py-1.5 font-medium">Status</th>
                        <th scope="col" className="py-1.5 text-right font-medium">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {sessions.map((s) => {
                        const v = (s.verdicts as unknown as { score: number; grade: string }[] | null)?.[0];
                        return (
                          <tr key={s.id as string}>
                            <td data-stack="title" className="py-2">{fmtDate(s.started_at as string, true)}</td>
                            <td data-label="Setup" className="py-2 capitalize">
                              {s.strictness as string} · {s.length as string} · {s.mode as string}
                            </td>
                            <td data-label="Status" className="py-2 capitalize">{s.status as string}</td>
                            <td data-label="Score" className="py-2 text-right tabular-nums">{v ? `${v.score} (${v.grade})` : "–"}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </SectionContent>
          </Section>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Section>
              <SectionHeader>
                <SectionTitle className="flex items-center gap-2 text-body">
                  <School className="size-4" aria-hidden /> Defense Rooms
                </SectionTitle>
              </SectionHeader>
              <SectionContent className="space-y-2 text-small">
                {(rooms ?? []).map((r) => (
                  <p key={r.id as string}>
                    Runs <span className="font-medium">{r.name as string}</span>
                  </p>
                ))}
                {(joined ?? []).map((j, i) => (
                  <p key={i}>
                    Member of <span className="font-medium">{(j.rooms as unknown as { name: string } | null)?.name ?? "a room"}</span>
                    <span className="text-muted-foreground"> · {j.share_scores ? "shares scores" : "scores private"}</span>
                  </p>
                ))}
                {!rooms?.length && !joined?.length && <p className="text-muted-foreground">Not in any room.</p>}
              </SectionContent>
            </Section>
            <Section>
              <SectionHeader>
                <SectionTitle className="flex items-center gap-2 text-body">
                  <Bot className="size-4" aria-hidden /> AI calls by feature
                </SectionTitle>
              </SectionHeader>
              <SectionContent className="space-y-1.5 text-small">
                {[...byKind.entries()]
                  .sort((a, b) => b[1] - a[1])
                  .map(([k, n]) => (
                    <p key={k} className="flex justify-between">
                      <span>{kindLabel(k)}</span>
                      <span className="tabular-nums">{n}</span>
                    </p>
                  ))}
                {byKind.size === 0 && <p className="text-muted-foreground">No AI calls yet.</p>}
              </SectionContent>
            </Section>
          </div>
        </div>

        <div className="space-y-5">
          <UserActions
            user={{
              id,
              name,
              email: (p.email as string | null) ?? "",
              role: (p.role as "student" | "lecturer" | "admin" | null) ?? null,
              lecturerStatus: (p.lecturer_status as "pending" | "approved" | "rejected" | null) ?? null,
              isPro: Boolean(p.is_pro),
              suspended: Boolean(p.suspended_at),
              isMe: id === me,
            }}
          />
          <Section>
            <SectionHeader>
              <SectionTitle className="flex items-center gap-2 text-body">
                <Ban className="size-4" aria-hidden /> Admin history
              </SectionTitle>
            </SectionHeader>
            <SectionContent>
              {!audit?.length ? (
                <p className="text-small text-muted-foreground">No admin actions on this account yet.</p>
              ) : (
                <ul className="space-y-2 text-small">
                  {audit.map((a) => (
                    <li key={a.id as number} className="flex justify-between gap-3">
                      <span className="font-mono text-xs">{a.action as string}</span>
                      <span className="text-xs text-muted-foreground">{fmtDate(a.created_at as string, true)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </SectionContent>
          </Section>
        </div>
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
