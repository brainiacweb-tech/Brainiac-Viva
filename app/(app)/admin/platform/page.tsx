import type { Metadata } from "next";
import { SlidersHorizontal } from "lucide-react";
import { PlatformSettings } from "@/components/admin/platform-settings";
import { PageHeader } from "@/components/shell/page-header";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Platform" };
export const dynamic = "force-dynamic";

export default async function AdminPlatformPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHeader icon={SlidersHorizontal} title="Platform" description="Switches and limits for the whole app. Changes apply within seconds, no deploy needed, and every change is written to the audit log." />
      <PlatformSettings initial={settings} />
    </>
  );
}
