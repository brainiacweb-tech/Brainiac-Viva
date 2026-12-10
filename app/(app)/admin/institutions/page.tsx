import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import { InstitutionsManager } from "@/components/admin/institutions-manager";
import { PageHeader } from "@/components/shell/page-header";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Institutions" };
export const dynamic = "force-dynamic";

export default async function AdminInstitutionsPage() {
  await requireAdmin();
  const admin = createAdminClient();
  const [{ data: insts }, { data: members }, { data: unlisted }] = await Promise.all([
    admin.from("institutions").select("id, name, country").order("name"),
    admin.from("profiles").select("institution_id").not("institution_id", "is", null).limit(50000),
    admin.from("profiles").select("settings").is("institution_id", null).limit(2000),
  ]);

  const users = new Map<string, number>();
  for (const m of members ?? []) users.set(m.institution_id as string, (users.get(m.institution_id as string) ?? 0) + 1);
  const typed = new Map<string, number>();
  for (const u of unlisted ?? []) {
    const n = (u.settings as { institution_other?: string } | null)?.institution_other?.trim();
    if (n) typed.set(n, (typed.get(n) ?? 0) + 1);
  }
  const known = new Set((insts ?? []).map((i) => (i.name as string).toLowerCase()));

  return (
    <>
      <PageHeader icon={Building2} title="Institutions" description="The universities users pick from at onboarding." />
      <InstitutionsManager
        institutions={(insts ?? []).map((i) => ({ id: i.id as string, name: i.name as string, country: i.country as string, users: users.get(i.id as string) ?? 0 }))}
        suggestions={[...typed.entries()].filter(([n]) => !known.has(n.toLowerCase())).map(([name, count]) => ({ name, count }))}
      />
    </>
  );
}
