"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Gavel } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const LINES = [
  "The panel is comparing notes…",
  "Dr. Mensah is checking your methodology answers…",
  "Prof. Owusu is weighing your contribution…",
  "Dr. Asante is reviewing the technical details…",
  "Writing better answers for you…",
];

export function useRotatingLine() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((l) => (l + 1) % LINES.length), 3500);
    return () => clearInterval(t);
  }, []);
  return LINES[i]!;
}

/** Shown while the verdict is generated (can take ~30-60 s on the deep model). */
export function Deliberating({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const line = useRotatingLine();
  const [error, setError] = useState<string | null>(null);
  const ran = useRef(false);

  const run = async () => {
    setError(null);
    const res = await fetch(`/api/defense/${sessionId}/verdict`, { method: "POST" });
    if (res.ok) return router.refresh();
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    setError(j.error ?? "The panel couldn't finish the verdict. Try again.");
  };

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <DeliberatingScreen line={line} error={error} onRetry={run} />;
}

export function DeliberatingScreen({ line, error, onRetry }: { line: string; error: string | null; onRetry: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Gavel className="size-8 animate-confer" aria-hidden />
      </span>
      <h1 className="mt-6 text-title font-semibold">The panel is deliberating</h1>
      <p className="mt-2 text-muted-foreground" aria-live="polite">
        {error ? "Something went wrong." : line}
      </p>
      {!error && <p className="mt-1 text-xs text-muted-foreground">This usually takes under a minute.</p>}
      {error && (
        <>
          <Alert tone="error" className="mt-5 text-left">
            {error}
          </Alert>
          <Button className="mt-4" onClick={onRetry}>
            Try again
          </Button>
        </>
      )}
    </div>
  );
}
