import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GuestRoom } from "@/components/defense/guest-room";
import { loadDemoProject } from "@/lib/data/demo";
import { DEFAULT_PANEL } from "@/lib/panel/panelists";

export const metadata: Metadata = { title: "Demo defense" };
export const dynamic = "force-dynamic";

export default async function DemoLivePage() {
  const demo = await loadDemoProject();
  if (!demo) redirect("/demo");
  return <GuestRoom title={demo.ctxProject.title} panel={DEFAULT_PANEL} />;
}
