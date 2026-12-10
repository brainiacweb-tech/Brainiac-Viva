import type { Metadata } from "next";
import { Megaphone } from "lucide-react";
import { AnnouncementsManager } from "@/components/admin/announcements-manager";
import { PageHeader } from "@/components/shell/page-header";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Announcements" };
export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  const { data } = await createAdminClient()
    .from("announcements")
    .select("id, title, body, tone, audience, active, starts_at, ends_at, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <>
      <PageHeader icon={Megaphone} title="Announcements" description="A banner at the top of the app for everyone, or just students or lecturers. Users can dismiss it." />
      <AnnouncementsManager
        items={(data ?? []).map((a) => ({
          id: a.id as string,
          title: a.title as string,
          body: a.body as string,
          tone: a.tone as "info" | "success" | "warning",
          audience: a.audience as "all" | "students" | "lecturers",
          active: Boolean(a.active),
          endsAt: (a.ends_at as string | null) ?? null,
          createdAt: a.created_at as string,
        }))}
      />
    </>
  );
}
