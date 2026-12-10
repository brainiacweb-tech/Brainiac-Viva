"use client";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  title: string;
  description: string;
  hasContent: boolean;
  busy: boolean;
  error: string | null;
  onGenerate: () => void;
  generateLabel?: string;
  updatedAt?: string | null;
  disabledReason?: string | null;
  children?: React.ReactNode;
}

export function SectionShell({ title, description, hasContent, busy, error, onGenerate, generateLabel = "Generate", updatedAt, disabledReason, children }: Props) {
  return (
    <section aria-labelledby={`h-${title}`} className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`h-${title}`} className="text-title font-semibold">
            {title}
          </h2>
          <p className="text-small text-muted-foreground">{description}</p>
          {updatedAt && <p className="mt-0.5 text-xs text-muted-foreground">Updated {new Date(updatedAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>}
        </div>
        {!disabledReason && (
          <Button variant={hasContent ? "outline" : "default"} onClick={onGenerate} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : hasContent ? <RefreshCw /> : <Sparkles />}
            {hasContent ? "Regenerate" : generateLabel}
          </Button>
        )}
      </div>
      {disabledReason && <Alert tone="info">{disabledReason}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}
      {busy && !hasContent ? (
        <div className="space-y-3" aria-live="polite" aria-label="Generating">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-2/3" />
        </div>
      ) : (
        children
      )}
    </section>
  );
}
