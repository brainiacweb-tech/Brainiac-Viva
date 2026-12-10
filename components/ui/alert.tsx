import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES = {
  error: { icon: AlertCircle, cls: "border-danger/30 bg-danger/8 text-danger" },
  success: { icon: CheckCircle2, cls: "border-success/30 bg-success/8 text-success" },
  info: { icon: Info, cls: "border-border bg-secondary/60 text-secondary-foreground" },
};

export function Alert({ tone = "info", children, className }: { tone?: keyof typeof STYLES; children: React.ReactNode; className?: string }) {
  const { icon: Icon, cls } = STYLES[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-2.5 rounded-lg border px-3.5 py-3 text-small", cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
