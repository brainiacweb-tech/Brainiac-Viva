/** Browser side: sends an error report to /api/errors. Safe to call anywhere; never throws. */

// Noise that isn't ours to fix: browser quirks, extensions, cross-origin scripts we can't see into.
const IGNORE = [/ResizeObserver loop/i, /^Script error\.?$/i, /chrome-extension:|moz-extension:|safari-extension:/i, /Non-Error promise rejection captured/i, /AbortError|The user aborted a request/i];

let sent = 0;

export function reportError(message: string, opts: { digest?: string | null; source?: string | null } = {}) {
  try {
    if (!message || IGNORE.some((r) => r.test(message) || (opts.source ? r.test(opts.source) : false))) return;
    if (++sent > 10) return; // per page load
    const body = JSON.stringify({ message: message.slice(0, 1000), path: location.pathname, digest: opts.digest ?? null });
    if (navigator.sendBeacon?.("/api/errors", new Blob([body], { type: "application/json" }))) return;
    void fetch("/api/errors", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {
    // reporting must never cause an error of its own
  }
}

export function describe(err: unknown) {
  if (err instanceof Error) return `${err.name}: ${err.message}`;
  return typeof err === "string" ? err : "unknown error";
}
