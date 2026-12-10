import { AnnouncementBanner } from "@/components/shell/announcement-banner";
import { AppShell } from "@/components/shell/app-shell";
import { navFor } from "@/components/shell/nav-config";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ROLE_LABEL = { student: "Student", lecturer: "Lecturer", admin: "Admin" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  // RLS returns only live announcements to non-admins; filter by audience here.
  const supabase = await createClient();
  const { data: ann } = await supabase
    .from("announcements")
    .select("id, title, body, tone, audience, active, starts_at, ends_at")
    .eq("active", true)
    .lte("starts_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(5);
  const banners = (ann ?? [])
    .filter((a) => !a.ends_at || new Date(a.ends_at as string) > new Date())
    .filter((a) => a.audience === "all" || (a.audience === "students" && profile.role === "student") || (a.audience === "lecturers" && profile.role === "lecturer"))
    .map((a) => ({ id: a.id as string, title: a.title as string, body: a.body as string, tone: a.tone as "info" | "success" | "warning" }));
  const roleLabel =
    profile.role === "lecturer" && profile.lecturer_status !== "approved"
      ? "Lecturer · verifying"
      : profile.role
        ? ROLE_LABEL[profile.role]
        : "";
  return (
    <AppShell
      nav={navFor(profile.role)}
      user={{ name: profile.full_name ?? profile.email ?? "You", avatar: profile.avatar_url ?? profile.avatar_url_google, roleLabel }}
    >
      {banners.length > 0 && <AnnouncementBanner items={banners} />}
      {children}
    </AppShell>
  );
}
