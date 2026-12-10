import "server-only";
import { costUsd } from "@/lib/ai/client";
import { createAdminClient } from "@/lib/supabase/admin";

interface UsageRow {
  user_id: string | null;
  kind: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  created_at: string;
}

export interface Bucket {
  calls: number;
  inTok: number;
  outTok: number;
  cost: number;
}

const empty = (): Bucket => ({ calls: 0, inTok: 0, outTok: 0, cost: 0 });

/** AI usage and estimated cost for the last `days` days. Token counts only; never any content. */
export async function loadUsage(days = 30) {
  const admin = createAdminClient();
  const since = new Date(Date.now() - days * 86_400_000);
  const { data } = await admin
    .from("usage_log")
    .select("user_id, kind, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, created_at")
    .gte("created_at", since.toISOString())
    .order("created_at", { ascending: true })
    .limit(50000);

  const byKind = new Map<string, Bucket>();
  const byModel = new Map<string, Bucket>();
  const byUser = new Map<string, Bucket>();
  const byDay = new Map<string, number>();
  for (let i = days - 1; i >= 0; i--) byDay.set(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10), 0);
  const total = empty();

  for (const u of (data ?? []) as UsageRow[]) {
    const c = costUsd(u.model, u.input_tokens, u.output_tokens, u.cache_read_tokens, u.cache_write_tokens);
    for (const [map, key] of [
      [byKind, u.kind],
      [byModel, u.model],
      [byUser, u.user_id ?? "guest"],
    ] as const) {
      const b = map.get(key) ?? empty();
      b.calls += 1;
      b.inTok += u.input_tokens;
      b.outTok += u.output_tokens;
      b.cost += c;
      map.set(key, b);
    }
    total.calls += 1;
    total.inTok += u.input_tokens;
    total.outTok += u.output_tokens;
    total.cost += c;
    const day = u.created_at.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + c);
  }

  const userIds = [...byUser.keys()].filter((k) => k !== "guest");
  const { data: names } = userIds.length ? await admin.from("profiles").select("id, full_name, email").in("id", userIds) : { data: [] };
  const nameOf = new Map((names ?? []).map((n) => [n.id as string, (n.full_name as string | null) ?? (n.email as string | null) ?? "Unknown"]));

  const sorted = (m: Map<string, Bucket>) => [...m.entries()].sort((a, b) => b[1].cost - a[1].cost);
  return {
    days,
    total,
    byKind: sorted(byKind),
    byModel: sorted(byModel),
    topUsers: sorted(byUser)
      .slice(0, 10)
      .map(([id, b]) => ({ id, name: id === "guest" ? "Guest demo" : (nameOf.get(id) ?? "Deleted user"), ...b })),
    byDay: [...byDay.entries()].map(([day, cost]) => ({ day: day.slice(5), cost: Math.round(cost * 10000) / 10000 })),
  };
}

export const money = (n: number) => (n < 0.01 && n > 0 ? "<$0.01" : `$${n.toFixed(2)}`);
export const kindLabel = (k: string) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
