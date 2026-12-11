"use client";

import { useEffect } from "react";
import { describe, reportError } from "@/lib/report-error";

/** Last resort when the root layout itself fails: plain markup, no app styles or providers. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    reportError(describe(error), { digest: error.digest });
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", fontFamily: "system-ui, sans-serif", background: "#141416", color: "#f4f4f5" }}>
        <main style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22, margin: 0 }}>Brainiac Viva hit a problem</h1>
          <p style={{ color: "#a1a1aa", fontSize: 14 }}>We&apos;ve been told about it. Please try again.</p>
          <button onClick={reset} style={{ marginTop: 12, padding: "10px 18px", borderRadius: 10, border: 0, background: "#c94f6d", color: "#fff", fontSize: 15, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
