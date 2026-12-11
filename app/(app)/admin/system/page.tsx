import type { Metadata } from "next";
import { CheckCircle2, CircleAlert, CircleX, HeartPulse } from "lucide-react";
import { ago, fmtDate } from "@/components/admin/bits";
import { PageHeader } from "@/components/shell/page-header";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { getSettings } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "System health" };
export const dynamic = "force-dynamic";

type Level = "ok" | "warn" | "bad";
interface Check {
  name: string;
  level: Level;
  detail: string;
}

async function timed<T>(fn: () => PromiseLike<T>): Promise<{ ms: number; value: T | null; failed: boolean }> {
  const t = performance.now();
  try {
    const value = await fn();
    return { ms: Math.round(performance.now() - t), value, failed: false };
  } catch {
    return { ms: Math.round(performance.now() - t), value: null, failed: true };
  }
}

export default async function AdminSystemPage() {
  const admin = createAdminClient();
  const settings = await getSettings();
  const dayAgo = new Date(Date.now() - 24 * 3_600_000).toISOString();
  const [db, auth, storage, docs, lastUsage, failedDocs, stuck, errors24h, recentErrors, demoToday] = await Promise.all([
    timed(() => admin.from("profiles").select("id", { count: "exact", head: true })),
    timed(() => admin.auth.admin.listUsers({ page: 1, perPage: 1 })),
    timed(() => admin.storage.getBucket("documents")),
    admin.from("documents").select("pages, status").limit(50000),
    admin.from("usage_log").select("created_at, model").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    admin.from("documents").select("id", { count: "exact", head: true }).eq("status", "failed"),
    admin.from("defense_sessions").select("id", { count: "exact", head: true }).in("status", ["active", "paused"]).lt("started_at", new Date(Date.now() - 6 * 3_600_000).toISOString()),
    admin.from("error_log").select("id", { count: "exact", head: true }).gte("created_at", dayAgo),
    admin.from("error_log").select("id, created_at, source, path, message, user_id").order("created_at", { ascending: false }).limit(25),
    admin.from("demo_usage").select("kind, n").eq("day", new Date().toISOString().slice(0, 10)),
  ]);
  const errorCount = errors24h.count ?? 0;
  const demoStarts = (demoToday.data ?? []).filter((r) => r.kind === "start").reduce((a, r) => a + (r.n as number), 0);
  const demoVerdicts = (demoToday.data ?? []).filter((r) => r.kind === "verdict").reduce((a, r) => a + (r.n as number), 0);

  const speed = (ms: number): Level => (ms < 400 ? "ok" : ms < 1500 ? "warn" : "bad");
  const anthropic = Boolean(process.env.ANTHROPIC_API_KEY);
  const mocked = process.env.AI_MOCK === "1";
  const storageBucket = storage.value as { data: { public?: boolean } | null } | null;
  const bucketPublic = Boolean(storageBucket?.data?.public);
  const pages = (docs.data ?? []).reduce((a, d) => a + ((d.pages as number | null) ?? 0), 0);

  const checks: Check[] = [
    { name: "Database", level: db.failed ? "bad" : speed(db.ms), detail: db.failed ? "Not reachable" : `Responded in ${db.ms} ms` },
    { name: "Sign-in service", level: auth.failed ? "bad" : speed(auth.ms), detail: auth.failed ? "Not reachable" : `Responded in ${auth.ms} ms` },
    {
      name: "Document storage",
      level: storage.failed || !storageBucket?.data ? "bad" : bucketPublic ? "bad" : "ok",
      detail: storage.failed || !storageBucket?.data ? "Bucket missing" : bucketPublic ? "Bucket is PUBLIC: documents could leak. Make it private." : "Private bucket, signed links only",
    },
    {
      name: "Claude API",
      level: !anthropic ? "bad" : mocked ? "warn" : !settings.ai_enabled ? "warn" : "ok",
      detail: !anthropic ? "ANTHROPIC_API_KEY is not set" : mocked ? "Mock mode is on (AI_MOCK=1): answers are fake" : !settings.ai_enabled ? "Paused from Platform settings" : `Key set · last call ${lastUsage.data ? fmtDate(lastUsage.data.created_at as string, true) : "never"}`,
    },
    { name: "Service key", level: process.env.SUPABASE_SERVICE_ROLE_KEY ? "ok" : "bad", detail: process.env.SUPABASE_SERVICE_ROLE_KEY ? "Set (server only)" : "Missing" },
    { name: "App URL", level: process.env.NEXT_PUBLIC_APP_URL ? "ok" : "warn", detail: process.env.NEXT_PUBLIC_APP_URL ?? "NEXT_PUBLIC_APP_URL not set: share links fall back to the request host" },
    { name: "Maintenance mode", level: settings.maintenance_mode ? "warn" : "ok", detail: settings.maintenance_mode ? "ON: only admins can use the app" : "Off" },
    { name: "Failed document parses", level: (failedDocs.count ?? 0) > 0 ? "warn" : "ok", detail: `${failedDocs.count ?? 0} document(s) failed to parse` },
    {
      name: "Errors (last 24 hours)",
      level: errorCount >= 20 ? "bad" : errorCount > 0 ? "warn" : "ok",
      detail: errorCount ? `${errorCount} unexpected error(s). The latest are listed below.` : "None recorded",
    },
    { name: "Stuck sessions", level: (stuck.count ?? 0) > 0 ? "warn" : "ok", detail: `${stuck.count ?? 0} open for over 6 hours (close them on the Sessions page)` },
  ];
  const worst: Level = checks.some((c) => c.level === "bad") ? "bad" : checks.some((c) => c.level === "warn") ? "warn" : "ok";

  return (
    <>
      <PageHeader icon={HeartPulse} title="System health" description="Live checks of the services Brainiac Viva depends on. Reload the page to run them again." />
      <div
        className={cn(
          "mb-6 flex items-center gap-3 rounded-xl border p-4",
          worst === "ok" ? "border-success/30 bg-success/8" : worst === "warn" ? "border-warning/40 bg-warning/10" : "border-danger/30 bg-danger/8",
        )}
        role="status"
      >
        <LevelIcon level={worst} className="size-6" />
        <p className="font-medium">{worst === "ok" ? "All systems normal." : worst === "warn" ? "Working, with things to look at." : "Something needs fixing now."}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">Checks</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <ul className="divide-y">
              {checks.map((c) => (
                <li key={c.name} className="flex items-start gap-3 py-3">
                  <LevelIcon level={c.level} className="mt-0.5 size-5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-small font-medium">{c.name}</p>
                    <p className="break-words text-small text-muted-foreground">{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </SectionContent>
        </Section>
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">Data</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <dl className="space-y-2 text-small">
              <Row k="Accounts" v={String(db.value && "count" in (db.value as object) ? ((db.value as { count: number | null }).count ?? 0) : "–")} />
              <Row k="Documents" v={String(docs.data?.length ?? 0)} />
              <Row k="Pages parsed" v={pages.toLocaleString()} />
              <Row k="Guest demos today" v={`${demoStarts} started · ${demoVerdicts} verdicts`} />
              <Row k="Environment" v={process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown"} />
              <Row k="Region" v={process.env.VERCEL_REGION ?? "local"} />
            </dl>
          </SectionContent>
        </Section>
      </div>

      <Section className="mt-8">
        <SectionHeader>
          <SectionTitle className="text-body">Recent errors</SectionTitle>
          <SectionDescription>Unexpected failures on the server and in students&apos; browsers. Document content is never recorded.</SectionDescription>
        </SectionHeader>
        <SectionContent>
          {(recentErrors.data ?? []).length === 0 ? (
            <p className="text-small text-muted-foreground">Nothing has gone wrong yet.</p>
          ) : (
            <ul className="divide-y">
              {(recentErrors.data ?? []).map((e) => (
                <li key={e.id as number} className="py-3 text-small">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <span className={cn("rounded px-1.5 py-0.5 font-medium", e.source === "server" ? "bg-danger/10 text-danger" : "bg-warning/15 text-warning")}>{e.source === "server" ? "Server" : "Browser"}</span>
                    <span title={fmtDate(e.created_at as string, true)}>{ago(e.created_at as string)}</span>
                    {e.path ? <span className="font-mono">{e.path as string}</span> : null}
                    {e.user_id ? <span>signed-in user</span> : <span>guest</span>}
                  </div>
                  <p className="mt-1 break-words font-mono text-xs">{e.message as string}</p>
                </li>
              ))}
            </ul>
          )}
        </SectionContent>
      </Section>
    </>
  );
}

function LevelIcon({ level, className }: { level: Level; className?: string }) {
  if (level === "ok") return <CheckCircle2 className={cn("text-success", className)} aria-label="OK" />;
  if (level === "warn") return <CircleAlert className={cn("text-warning", className)} aria-label="Warning" />;
  return <CircleX className={cn("text-danger", className)} aria-label="Problem" />;
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="tabular-nums">{v}</dd>
    </div>
  );
}
