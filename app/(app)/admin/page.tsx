import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { LecturerApprovals } from "@/components/admin/lecturer-approvals";
import { PageHeader } from "@/components/shell/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { costUsd } from "@/lib/ai/client";
import { requireProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

interface UsageRow {
  kind: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
}

export default async function AdminPage() {
  const { profile } = await requireProfile();
  if (profile.role !== "admin") redirect("/home");
  const admin = createAdminClient();
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const [pendingRes, usersRes, sessionsRes, usageRes, unlistedRes] = await Promise.all([
    admin.from("profiles").select("id, full_name, email, department").eq("role", "lecturer").eq("lecturer_status", "pending").order("created_at"),
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("defense_sessions").select("id", { count: "exact", head: true }).gte("started_at", since),
    admin.from("usage_log").select("kind, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens").gte("created_at", since).limit(20000),
    admin.from("profiles").select("settings").is("institution_id", null).limit(500),
  ]);

  const byKind = new Map<string, { calls: number; inTok: number; outTok: number; cost: number }>();
  let total = 0;
  for (const u of (usageRes.data ?? []) as UsageRow[]) {
    const c = costUsd(u.model, u.input_tokens, u.output_tokens, u.cache_read_tokens, u.cache_write_tokens);
    total += c;
    const k = byKind.get(u.kind) ?? { calls: 0, inTok: 0, outTok: 0, cost: 0 };
    k.calls += 1;
    k.inTok += u.input_tokens;
    k.outTok += u.output_tokens;
    k.cost += c;
    byKind.set(u.kind, k);
  }
  const otherInstitutions = [
    ...new Set((unlistedRes.data ?? []).map((u) => (u.settings as { institution_other?: string } | null)?.institution_other).filter((n): n is string => Boolean(n))),
  ];
  const pending = (pendingRes.data ?? []).map((p) => ({ id: p.id as string, name: (p.full_name as string | null) ?? "Unknown", email: (p.email as string | null) ?? "", department: (p.department as string | null) ?? "" }));

  return (
    <>
      <PageHeader icon={ShieldCheck} title="Admin" description="Lecturer approvals, usage and AI cost. No project content is shown here." />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Users" value={String(usersRes.count ?? 0)} />
        <Stat label="Mock defenses (30 days)" value={String(sessionsRes.count ?? 0)} />
        <Stat label="AI cost (30 days)" value={`$${total.toFixed(2)}`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-body">Lecturers waiting for approval</CardTitle>
            <CardDescription>Check they are real staff before approving: approved lecturers can create rooms.</CardDescription>
          </CardHeader>
          <CardContent>
            <LecturerApprovals rows={pending} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-body">Usage by feature (30 days)</CardTitle>
            <CardDescription>Token counts and estimated cost from the usage log.</CardDescription>
          </CardHeader>
          <CardContent>
            <table className="w-full text-small">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-1 font-medium">Feature</th>
                  <th className="py-1 text-right font-medium">Calls</th>
                  <th className="py-1 text-right font-medium">Tokens in/out</th>
                  <th className="py-1 text-right font-medium">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {[...byKind.entries()]
                  .sort((a, b) => b[1].cost - a[1].cost)
                  .map(([k, v]) => (
                    <tr key={k}>
                      <td className="py-1.5">{k.replace(/_/g, " ")}</td>
                      <td className="py-1.5 text-right tabular-nums">{v.calls}</td>
                      <td className="py-1.5 text-right tabular-nums">
                        {Math.round(v.inTok / 1000)}k / {Math.round(v.outTok / 1000)}k
                      </td>
                      <td className="py-1.5 text-right tabular-nums">${v.cost.toFixed(2)}</td>
                    </tr>
                  ))}
                {byKind.size === 0 && (
                  <tr>
                    <td colSpan={4} className="py-3 text-muted-foreground">
                      No AI usage yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
        {otherInstitutions.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-body">Institutions to add</CardTitle>
              <CardDescription>Typed in by users at onboarding. Add them to the institutions table.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-wrap gap-2 text-small">
                {otherInstitutions.map((n) => (
                  <li key={n} className="rounded-full bg-secondary px-3 py-1">
                    {n}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="font-display text-title font-semibold tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}
