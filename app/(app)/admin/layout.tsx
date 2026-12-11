import { AdminTabs } from "@/components/admin/admin-tabs";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    // data-wide lets the app shell give admin pages a wider content area for their tables.
    <div data-wide>
      <AdminTabs />
      {children}
    </div>
  );
}
