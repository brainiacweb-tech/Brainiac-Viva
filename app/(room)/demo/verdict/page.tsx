import type { Metadata } from "next";
import { DemoVerdict } from "@/components/verdict/demo-verdict";

export const metadata: Metadata = { title: "Demo verdict" };

export default function DemoVerdictPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <DemoVerdict />
    </div>
  );
}
