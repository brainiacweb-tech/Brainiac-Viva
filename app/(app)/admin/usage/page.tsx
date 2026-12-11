import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { CostChart } from "@/components/admin/cost-chart";
import { PageHeader } from "@/components/shell/page-header";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { requireAdmin } from "@/lib/auth";
import { type Bucket, kindLabel, loadUsage, money } from "@/lib/data/admin";
import { DAILY_CAPS } from "@/lib/limits";

export const metadata: Metadata = { title: "Usage and cost" };
export const dynamic = "force-dynamic";

export default async function AdminUsagePage() {
  await requireAdmin();
  const u = await loadUsage(30);
  const peak = u.byDay.reduce((m, d) => (d.cost > m.cost ? d : m), { day: "–", cost: 0 });

  return (
    <>
      <PageHeader icon={BarChart3} title="Usage and cost" description="AI calls and estimated Anthropic cost for the last 30 days. Token counts only, never any content." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Estimated cost" value={money(u.total.cost)} />
        <Stat label="AI calls" value={u.total.calls.toLocaleString()} />
        <Stat label="Tokens in / out" value={`${k(u.total.inTok)} / ${k(u.total.outTok)}`} />
        <Stat label="Busiest day" value={peak.cost ? `${peak.day} · ${money(peak.cost)}` : "–"} />
      </div>

      <Section className="mb-5">
        <SectionHeader>
          <SectionTitle className="text-body">Cost per day</SectionTitle>
          <SectionDescription>
            Total {money(u.total.cost)} over 30 days{peak.cost ? `, busiest day ${peak.day}` : ""}.
          </SectionDescription>
        </SectionHeader>
        <SectionContent>
          <CostChart data={u.byDay} />
        </SectionContent>
      </Section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BucketTable title="By feature" rows={u.byKind.map(([key, b]) => ({ key: kindLabel(key), ...b }))} total={u.total.cost} />
        <BucketTable title="By model" rows={u.byModel.map(([key, b]) => ({ key, ...b }))} total={u.total.cost} />
        <BucketTable title="Top users by cost" rows={u.topUsers.map((t) => ({ key: t.name, calls: t.calls, inTok: t.inTok, outTok: t.outTok, cost: t.cost }))} total={u.total.cost} />
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">Daily limits per user</SectionTitle>
            <SectionDescription>For free accounts; Pro accounts get 4x. Scale them up or down on the Platform page.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <ul className="divide-y text-small">
              {Object.entries(DAILY_CAPS).map(([kind, cap]) => (
                <li key={kind} className="flex justify-between py-1.5">
                  <span>{kindLabel(kind)}</span>
                  <span className="tabular-nums">{cap} / day</span>
                </li>
              ))}
            </ul>
          </SectionContent>
        </Section>
      </div>
    </>
  );
}

const k = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : `${Math.round(n / 1000)}k`);

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Section>
      <SectionContent className="space-y-1">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-display text-body font-semibold tabular-nums sm:text-title">{value}</p>
      </SectionContent>
    </Section>
  );
}

function BucketTable({ title, rows, total }: { title: string; rows: (Bucket & { key: string })[]; total: number }) {
  return (
    <Section>
      <SectionHeader>
        <SectionTitle className="text-body">{title}</SectionTitle>
      </SectionHeader>
      <SectionContent>
        {rows.length === 0 ? (
          <p className="text-small text-muted-foreground">No AI usage yet.</p>
        ) : (
          <table className="w-full text-small">
            <thead className="text-left text-muted-foreground">
              <tr>
                <th scope="col" className="py-1 font-medium">Name</th>
                <th scope="col" className="py-1 text-right font-medium">Calls</th>
                <th scope="col" className="py-1 text-right font-medium">Cost</th>
                <th scope="col" className="py-1 text-right font-medium">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.key}>
                  <td className="py-1.5 pr-3 [overflow-wrap:anywhere]">{r.key}</td>
                  <td className="py-1.5 text-right tabular-nums">{r.calls}</td>
                  <td className="py-1.5 text-right tabular-nums">{money(r.cost)}</td>
                  <td className="py-1.5 text-right tabular-nums">{total ? Math.round((100 * r.cost) / total) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SectionContent>
    </Section>
  );
}
