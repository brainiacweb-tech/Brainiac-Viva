"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { describe, reportError } from "@/lib/report-error";

/** Shown when a page fails to render. The error is reported so it shows up on the admin System page. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportError(describe(error), { digest: error.digest });
  }, [error]);

  return (
    <main id="main" className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-warning/15 text-warning">
        <TriangleAlert className="size-7" aria-hidden />
      </span>
      <h1 className="mt-5 text-title font-semibold">This page hit a problem</h1>
      <p className="mt-2 text-small text-muted-foreground">We&apos;ve been told about it. Try again, and if it keeps happening, go back home and come in again.</p>
      <div className="mt-6 flex gap-2">
        <Button onClick={reset}>
          <RotateCcw /> Try again
        </Button>
        <Button asChild variant="ghost">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </main>
  );
}
