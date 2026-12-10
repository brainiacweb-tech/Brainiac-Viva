import type { Metadata } from "next";
import { LineChart } from "lucide-react";
import { EmptyState } from "@/components/shell/empty-state";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage() {
  return (
    <>
      <PageHeader title="Progress" description="Scores over time, criterion trends and your readiness meter." />
      <EmptyState
        icon={LineChart}
        title="No sessions yet"
        body="Your first mock defense will draw the first point on this chart. Even a Quick 5-question session counts."
        action={{ href: "/defend", label: "Start a mock defense" }}
      />
    </>
  );
}
