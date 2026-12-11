import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import { fmtDate } from "@/components/admin/bits";
import { PageHeader } from "@/components/shell/page-header";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { createAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit log" };
export const dynamic = "force-dynamic";

const GROUPS = [
  ["all", "Everything"],
  ["user", "Users"],
  ["lecturer", "Lecturers"],
  ["bulk", "Bulk"],
  ["settings", "Platform"],
  ["announcement", "Announcements"],
  ["room", "Rooms"],
  ["session", "Sessions"],
  ["institution", "Institutions"],
] as const;

const LABEL: Record<string, string> = {
  "lecturer.approved": "Approved a lecturer",
  "lecturer.rejected": "Rejected or revoked a lecturer",
  "lecturer.pending": "Set a lecturer back to pending",
  "user.role": "Changed a role",
  "user.pro_on": "Granted Pro",
  "user.pro_off": "Removed Pro",
  "user.suspend": "Suspended a user",
  "user.unsuspend": "Unsuspended a user",
  "user.delete": "Deleted a user",
  "settings.update": "Changed platform settings",
  "announcement.create": "Published an announcement",
  "announcement.show": "Showed an announcement",
  "announcement.hide": "Hid an announcement",
  "announcement.delete": "Deleted an announcement",
  "room.delete": "Deleted a Defense Room",
  "session.abandon": "Ended a session",
  "sessions.close_stale": "Closed stuck sessions",
  "institution.add": "Added an institution",
  "institution.rename": "Renamed an institution",
  "institution.delete": "Deleted an institution",
};

function describe(action: string, details: Record<string, unknown>) {
  if (action.startsWith("bulk.")) return `Bulk ${action.slice(5).replace("_", " ")} on ${details.count ?? 0} user(s)`;
  const base = LABEL[action] ?? action;
  const extra = details.role ? ` to ${details.role}` : details.name ? `: ${details.name}` : details.title ? `: ${details.title}` : details.reason ? ` (${details.reason})` : "";
  if (action === "settings.update") {
    const keys = Object.entries(details).map(([k, v]) => `${k.replace(/_/g, " ")} = ${JSON.stringify(v)}`);
    return `${base}: ${keys.join(", ")}`;
  }
  if (action === "sessions.close_stale") return `${base} (${details.count ?? 0})`;
  return base + extra;
}

export default async function AdminAuditPage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const { group = "all" } = await searchParams;
  const admin = createAdminClient();
  let q = admin.from("admin_audit").select("id, actor_id, action, target_type, target_id, details, created_at").order("created_at", { ascending: false }).limit(300);
  if (group !== "all" && GROUPS.some(([g]) => g === group)) q = q.like("action", `${group}%`);
  const { data: rows } = await q;

  const ids = [...new Set((rows ?? []).flatMap((r) => [r.actor_id, r.target_type === "user" ? r.target_id : null]).filter(Boolean) as string[])];
  const { data: people } = ids.length ? await admin.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const who = new Map((people ?? []).map((p) => [p.id as string, (p.full_name as string | null) ?? (p.email as string | null) ?? "Unknown"]));

  return (
    <>
      <PageHeader icon={ScrollText} title="Audit log" description="Every change an admin makes, who made it and when. Entries can't be edited or deleted from the app." />
      <Section>
        <SectionHeader>
          <SectionTitle className="text-body">{rows?.length ?? 0} entries{rows?.length === 300 ? " (latest 300)" : ""}</SectionTitle>
          <SectionDescription>
            <span className="mt-1 flex flex-wrap gap-2">
              {GROUPS.map(([g, l]) => (
                <Link
                  key={g}
                  href={g === "all" ? "/admin/audit" : `/admin/audit?group=${g}`}
                  aria-current={group === g ? "page" : undefined}
                  className={cn("inline-flex h-9 items-center rounded-full border px-3.5", group === g ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:text-foreground")}
                >
                  {l}
                </Link>
              ))}
            </span>
          </SectionDescription>
        </SectionHeader>
        <SectionContent>
          {!rows?.length ? (
            <p className="text-small text-muted-foreground">Nothing logged yet. Actions you take in the admin pages will appear here.</p>
          ) : (
            <ol className="divide-y">
              {rows.map((r) => {
                const target = r.target_type === "user" && r.target_id ? who.get(r.target_id as string) : null;
                return (
                  <li key={r.id as number} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-start sm:gap-4">
                    <time className="w-40 shrink-0 text-xs text-muted-foreground" dateTime={r.created_at as string}>
                      {fmtDate(r.created_at as string, true)}
                    </time>
                    <div className="min-w-0 text-small">
                      <p>
                        <span className="font-medium">{r.actor_id ? (who.get(r.actor_id as string) ?? "Deleted admin") : "System"}</span>{" "}
                        <span className="text-muted-foreground">{describe(r.action as string, (r.details as Record<string, unknown>) ?? {})}</span>
                        {target && (
                          <>
                            {" "}
                            <Link href={`/admin/users/${r.target_id}`} className="font-medium underline-offset-2 hover:underline">
                              {target}
                            </Link>
                          </>
                        )}
                        {r.target_type === "user" && !target && r.action !== "user.delete" && <span className="text-muted-foreground"> (account deleted)</span>}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </SectionContent>
      </Section>
    </>
  );
}
