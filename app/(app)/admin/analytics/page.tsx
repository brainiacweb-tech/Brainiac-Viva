import type { Metadata } from "next";
import { Activity, Gavel, Target, TrendingUp, UserPlus, Users } from "lucide-react";
import { BarList, Stat } from "@/components/admin/bits";
import { TrendChart } from "@/components/admin/trend-chart";
import { PageHeader } from "@/components/shell/page-header";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

const DAYS = 30;
const dayKey = (iso: string) => iso.slice(0, 10);

export default async function AdminAnalyticsPage() {
  const admin = createAdminClient();
  const since = new Date(Date.now() - DAYS * 86_400_000).toISOString();
  const [{ data: profiles }, { data: projects }, { data: sessions }, { data: verdicts }, { data: usage }, { data: members }] = await Promise.all([
    admin.from("profiles").select("id, role, onboarded, level, created_at, institutions(name)").not("email", "like", "%.invalid").limit(50000),
    admin.from("projects").select("id, owner_id, analysis, created_at").eq("is_demo", false).limit(50000),
    admin.from("defense_sessions").select("id, user_id, strictness, length, mode, status, started_at, ended_at").limit(50000),
    admin.from("verdicts").select("score, created_at, criteria, defense_sessions!inner(user_id)").limit(50000),
    admin.from("usage_log").select("user_id, created_at").gte("created_at", since).not("user_id", "is", null).limit(50000),
    admin.from("room_members").select("user_id").limit(50000),
  ]);

  // Daily series for the last 30 days.
  const days: string[] = [];
  for (let i = DAYS - 1; i >= 0; i--) days.push(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10));
  const series = new Map(days.map((d) => [d, { signups: 0, defenses: 0, active: new Set<string>() }]));
  for (const p of profiles ?? []) {
    const b = series.get(dayKey(p.created_at as string));
    if (b) b.signups++;
  }
  for (const s of sessions ?? []) {
    const b = series.get(dayKey(s.started_at as string));
    if (b) {
      b.defenses++;
      b.active.add(s.user_id as string);
    }
  }
  for (const u of usage ?? []) series.get(dayKey(u.created_at as string))?.active.add(u.user_id as string);
  const chart = days.map((d) => {
    const b = series.get(d)!;
    return { day: d.slice(5), signups: b.signups, defenses: b.defenses, active: b.active.size };
  });

  // Active users.
  const activeIn = (n: number) => {
    const cut = Date.now() - n * 86_400_000;
    const set = new Set<string>();
    for (const u of usage ?? []) if (new Date(u.created_at as string).getTime() >= cut) set.add(u.user_id as string);
    for (const s of sessions ?? []) if (new Date(s.started_at as string).getTime() >= cut) set.add(s.user_id as string);
    return set.size;
  };

  // Student funnel.
  const students = (profiles ?? []).filter((p) => p.role === "student");
  const studentIds = new Set(students.map((s) => s.id as string));
  const withProject = new Set((projects ?? []).map((p) => p.owner_id as string));
  const withAnalysis = new Set((projects ?? []).filter((p) => p.analysis).map((p) => p.owner_id as string));
  const withDefense = new Set((sessions ?? []).map((s) => s.user_id as string));
  const withVerdict = new Set((verdicts ?? []).map((v) => (v.defense_sessions as unknown as { user_id: string }).user_id));
  const inRoom = new Set((members ?? []).map((m) => m.user_id as string));
  const count = (s: Set<string>) => [...s].filter((id) => studentIds.has(id)).length;
  const funnel = [
    { label: "Signed up (all accounts)", value: profiles?.length ?? 0 },
    { label: "Finished onboarding", value: (profiles ?? []).filter((p) => p.onboarded).length },
    { label: "Students", value: students.length },
    { label: "Created a project", value: count(withProject) },
    { label: "Ran the Project Analysis", value: count(withAnalysis) },
    { label: "Started a mock defense", value: count(withDefense) },
    { label: "Got a verdict", value: count(withVerdict) },
    { label: "Joined a Defense Room", value: count(inRoom) },
  ];

  // Scores.
  const scores = (verdicts ?? []).map((v) => v.score as number);
  const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const bands = [
    ["80 to 100", 80, 101],
    ["70 to 79", 70, 80],
    ["60 to 69", 60, 70],
    ["50 to 59", 50, 60],
    ["Below 50", 0, 50],
  ] as const;
  const scoreBands = bands.map(([label, lo, hi]) => ({ label, value: scores.filter((s) => s >= lo && s < hi).length }));
  const crit = new Map<string, { sum: number; n: number }>();
  for (const v of verdicts ?? []) {
    for (const c of (v.criteria as { name?: string; key?: string; score?: number }[] | null) ?? []) {
      const k = c.name ?? c.key;
      if (!k || typeof c.score !== "number") continue;
      const b = crit.get(k) ?? { sum: 0, n: 0 };
      b.sum += c.score;
      b.n++;
      crit.set(k, b);
    }
  }
  const criteria = [...crit.entries()].map(([label, b]) => ({ label, value: Math.round(b.sum / b.n) })).sort((a, b) => a.value - b.value);

  // Breakdowns.
  const tally = <T,>(items: T[], key: (t: T) => string | null | undefined) => {
    const m = new Map<string, number>();
    for (const i of items) {
      const k = key(i) || "Not set";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  };
  const completed = (sessions ?? []).filter((s) => s.status === "completed");
  const completion = sessions?.length ? Math.round((100 * completed.length) / sessions.length) : 0;
  const minutes = completed
    .filter((s) => s.ended_at)
    .map((s) => (new Date(s.ended_at as string).getTime() - new Date(s.started_at as string).getTime()) / 60000)
    .filter((m) => m > 0 && m < 240);
  const avgMinutes = minutes.length ? Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length) : null;
  const total30 = chart.reduce((a, d) => ({ s: a.s + d.signups, d: a.d + d.defenses }), { s: 0, d: 0 });

  return (
    <>
      <PageHeader icon={TrendingUp} title="Analytics" description="Growth, engagement and results across the platform. Counts and scores only, never project content." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Users} label="Active today" value={activeIn(1)} sub={`${activeIn(7)} this week · ${activeIn(30)} this month`} />
        <Stat icon={UserPlus} label="Sign-ups (30 days)" value={total30.s} sub={`${profiles?.length ?? 0} accounts in total`} />
        <Stat icon={Gavel} label="Mock defenses (30 days)" value={total30.d} sub={`${completion}% finished · ${avgMinutes ?? "–"} min on average`} />
        <Stat icon={Target} label="Average score" value={avg ?? "–"} sub={`${scores.length} verdicts`} />
      </div>

      <Section className="mb-5">
        <SectionHeader>
          <SectionTitle className="flex items-center gap-2 text-body">
            <Activity className="size-4" aria-hidden /> Last 30 days
          </SectionTitle>
          <SectionDescription>
            {total30.s} sign-ups, {total30.d} mock defenses. Active means the person used an AI feature or started a defense that day.
          </SectionDescription>
        </SectionHeader>
        <SectionContent>
          <TrendChart
            data={chart}
            series={[
              { key: "active", label: "Active users", color: "var(--accent)" },
              { key: "signups", label: "Sign-ups", color: "var(--primary)" },
              { key: "defenses", label: "Mock defenses", color: "var(--success)" },
            ]}
          />
          <ul className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-accent" aria-hidden /> Active users</li>
            <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" aria-hidden /> Sign-ups</li>
            <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-success" aria-hidden /> Mock defenses</li>
          </ul>
        </SectionContent>
      </Section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BarList title="Student journey" rows={funnel} />
        <BarList title="Score spread" rows={scoreBands} empty="No verdicts yet." />
        <BarList title="Weakest criteria (average score)" rows={criteria} empty="No verdicts yet." />
        <BarList title="Accounts by institution" rows={tally(profiles ?? [], (p) => (p.institutions as unknown as { name: string } | null)?.name).slice(0, 10)} />
        <BarList title="Accounts by role" rows={tally(profiles ?? [], (p) => (p.role ? String(p.role).replace(/^./, (c) => c.toUpperCase()) : "Onboarding"))} />
        <BarList title="Students by level" rows={tally(students, (p) => p.level as string | null)} />
        <BarList title="Panel strictness chosen" rows={tally(sessions ?? [], (s) => ({ gentle: "Gentle", standard: "Standard", hard: "Hard Prof" })[s.strictness as string])} empty="No mock defenses yet." />
        <BarList title="Answer mode" rows={tally(sessions ?? [], (s) => (s.mode === "voice" ? "Voice" : "Typing"))} empty="No mock defenses yet." />
      </div>
    </>
  );
}
