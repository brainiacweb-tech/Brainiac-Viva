import type { Metadata } from "next";
import { Users } from "lucide-react";
import { UsersTable, type AdminUserRow } from "@/components/admin/users-table";
import { PageHeader } from "@/components/shell/page-header";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Users" };
export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { userId } = await requireAdmin();
  const admin = createAdminClient();
  const [{ data: profiles }, { data: sessions }, { data: verdicts }] = await Promise.all([
    admin
      .from("profiles")
      .select("id, full_name, email, role, lecturer_status, is_pro, onboarded, department, programme, level, created_at, suspended_at, institutions(name)")
      .not("email", "like", "%.invalid")
      .order("created_at", { ascending: false })
      .limit(2000),
    admin.from("defense_sessions").select("user_id").limit(50000),
    admin.from("verdicts").select("score, defense_sessions!inner(user_id)").limit(50000),
  ]);

  const sessionCount = new Map<string, number>();
  for (const s of sessions ?? []) sessionCount.set(s.user_id as string, (sessionCount.get(s.user_id as string) ?? 0) + 1);
  const best = new Map<string, number>();
  for (const v of verdicts ?? []) {
    const uid = (v.defense_sessions as unknown as { user_id: string }).user_id;
    best.set(uid, Math.max(best.get(uid) ?? 0, v.score as number));
  }

  const rows: AdminUserRow[] = (profiles ?? []).map((p) => ({
    id: p.id as string,
    name: (p.full_name as string | null) ?? "Unnamed",
    email: (p.email as string | null) ?? "",
    role: (p.role as AdminUserRow["role"]) ?? null,
    lecturerStatus: (p.lecturer_status as AdminUserRow["lecturerStatus"]) ?? null,
    isPro: Boolean(p.is_pro),
    onboarded: Boolean(p.onboarded),
    institution: (p.institutions as unknown as { name: string } | null)?.name ?? null,
    department: (p.department as string | null) ?? null,
    createdAt: p.created_at as string,
    sessions: sessionCount.get(p.id as string) ?? 0,
    bestScore: best.get(p.id as string) ?? null,
    isMe: p.id === userId,
    suspended: Boolean(p.suspended_at),
  }));

  return (
    <>
      <PageHeader icon={Users} title="Users" description="Everyone with an account. Open a name for full details. Tick several users for bulk actions. Admin accounts can't be changed here." />
      <UsersTable rows={rows} />
    </>
  );
}
