import { AppShell } from "@/components/shell/app-shell";
import { navFor } from "@/components/shell/nav-config";
import { requireProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ROLE_LABEL = { student: "Student", lecturer: "Lecturer", admin: "Admin" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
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
      {children}
    </AppShell>
  );
}
