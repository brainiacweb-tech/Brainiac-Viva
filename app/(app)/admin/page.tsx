import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BarChart3, Building2, Clock, FolderOpen, Gavel, School, ShieldCheck, UserPlus, Users } from "lucide-react";
import { LecturerApprovals } from "@/components/admin/lecturer-approvals";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { requireAdmin } from "@/lib/auth";
import { loadUsage, money } from "@/lib/data/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin overview" };
export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  await requireAdmin();
  const admin = createAdminClient();
  const week = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const count = (q: PromiseLike<{ count: number | null }>) => Promise.resolve(q).then((r) => r.count ?? 0);

  const [students, lecturers, newThisWeek, projects, sessions, sessionsWeek, rooms, pendingRes, recentRes, usage, unlistedRes] = await Promise.all([
    count(admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student")),
    count(admin.from("profiles").select("id", { count: "exact", head: true }).eq("role", "lecturer").eq("lecturer_status", "approved")),
    count(admin.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", week)),
    count(admin.from("projects").select("id", { count: "exact", head: true }).eq("is_demo", false)),
    count(admin.from("defense_sessions").select("id", { count: "exact", head: true })),
    count(admin.from("defense_sessions").select("id", { count: "exact", head: true }).gte("started_at", week)),
    count(admin.from("rooms").select("id", { count: "exact", head: true })),
    admin.from("profiles").select("id, full_name, email, department").eq("role", "lecturer").eq("lecturer_status", "pending").order("created_at"),
    admin.from("profiles").select("id, full_name, email, role, created_at").not("email", "like", "%.invalid").order("created_at", { ascending: false }).limit(6),
    loadUsage(30),
    admin.from("profiles").select("settings").is("institution_id", null).limit(500),
  ]);

  const pending = (pendingRes.data ?? []).map((p) => ({ id: p.id as string, name: (p.full_name as string | null) ?? "Unknown", email: (p.email as string | null) ?? "", department: (p.department as string | null) ?? "" }));
  const unlisted = new Set((unlistedRes.data ?? []).map((u) => (u.settings as { institution_other?: string } | null)?.institution_other).filter(Boolean)).size;

  return (
    <>
      <PageHeader icon={ShieldCheck} title="Admin overview" description="The whole platform at a glance. No project content is ever shown to admins." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Users} label="Students" value={students} />
        <Stat icon={School} label="Approved lecturers" value={lecturers} />
        <Stat icon={UserPlus} label="New sign-ups (7 days)" value={newThisWeek} />
        <Stat icon={FolderOpen} label="Projects" value={projects} />
        <Stat icon={Gavel} label="Mock defenses" value={sessions} hint={`${sessionsWeek} this week`} />
        <Stat icon={School} label="Defense Rooms" value={rooms} />
        <Stat icon={BarChart3} label="AI cost (30 days)" value={money(usage.total.cost)} hint={`${usage.total.calls} AI calls`} />
        <Stat icon={Clock} label="Lecturers waiting" value={pending.length} highlight={pending.length > 0} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">Lecturers waiting for approval</SectionTitle>
            <SectionDescription>Check they are real staff first: approved lecturers can create Defense Rooms and see shared student scores.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <LecturerApprovals rows={pending} />
          </SectionContent>
        </Section>

        <Section>
          <SectionHeader>
            <SectionTitle className="flex items-center justify-between text-body">
              Newest accounts
              <Button asChild size="sm" variant="ghost">
                <Link href="/admin/users">
                  All users <ArrowRight />
                </Link>
              </Button>
            </SectionTitle>
          </SectionHeader>
          <SectionContent>
            <ul className="divide-y">
              {(recentRes.data ?? []).map((u) => (
                <li key={u.id as string} className="flex items-center justify-between gap-3 py-2.5 text-small">
                  <span className="min-w-0">
                    <span className="block font-medium [overflow-wrap:anywhere]">{(u.full_name as string | null) ?? "Unnamed"}</span>
                    <span className="block text-xs text-muted-foreground [overflow-wrap:anywhere]">{u.email as string}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs capitalize">{(u.role as string | null) ?? "onboarding"}</span>
                </li>
              ))}
            </ul>
          </SectionContent>
        </Section>

        <Section>
          <SectionHeader>
            <SectionTitle className="flex items-center justify-between text-body">
              AI cost by feature (30 days)
              <Button asChild size="sm" variant="ghost">
                <Link href="/admin/usage">
                  Details <ArrowRight />
                </Link>
              </Button>
            </SectionTitle>
          </SectionHeader>
          <SectionContent>
            {usage.byKind.length === 0 ? (
              <p className="text-small text-muted-foreground">No AI usage yet.</p>
            ) : (
              <ul className="space-y-2">
                {usage.byKind.slice(0, 6).map(([k, v]) => (
                  <li key={k} className="text-small">
                    <div className="flex justify-between">
                      <span className="capitalize">{k.replace(/_/g, " ")}</span>
                      <span className="tabular-nums">{money(v.cost)}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${usage.total.cost ? (100 * v.cost) / usage.total.cost : 0}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionContent>
        </Section>

        <Section>
          <SectionHeader>
            <SectionTitle className="flex items-center justify-between text-body">
              Institutions
              <Button asChild size="sm" variant="ghost">
                <Link href="/admin/institutions">
                  Manage <ArrowRight />
                </Link>
              </Button>
            </SectionTitle>
            <SectionDescription>
              {unlisted > 0 ? `${unlisted} university name${unlisted === 1 ? "" : "s"} typed in at onboarding need adding to the list.` : "Every user's university is in the list."}
            </SectionDescription>
          </SectionHeader>
          <SectionContent>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/institutions">
                <Building2 /> Open institutions
              </Link>
            </Button>
          </SectionContent>
        </Section>
      </div>
    </>
  );
}

function Stat({ icon: Icon, label, value, hint, highlight }: { icon: typeof Users; label: string; value: number | string; hint?: string; highlight?: boolean }) {
  return (
    <Section className={highlight ? "border-accent/60" : undefined}>
      <SectionContent className="space-y-1">
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Icon className="size-3.5" aria-hidden /> {label}
        </p>
        <p className="font-display text-title font-semibold tabular-nums">{value}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </SectionContent>
    </Section>
  );
}
