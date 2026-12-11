import type { Instrumentation } from "next";

export async function register() {}

/** Errors thrown while rendering pages or running route handlers and actions that nothing else caught. */
export const onRequestError: Instrumentation.onRequestError = async (err, request) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // A redirect() or notFound() is control flow, not a failure.
  const digest = (err as { digest?: string } | null)?.digest;
  if (typeof digest === "string" && (digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_HTTP_ERROR_FALLBACK") || digest === "NEXT_NOT_FOUND")) return;
  const { describeError, logError } = await import("@/lib/error-log");
  const ua = request.headers["user-agent"];
  logError({
    source: "server",
    message: describeError(err),
    path: request.path.split("?")[0],
    digest: digest ?? null,
    userAgent: Array.isArray(ua) ? ua[0] : (ua ?? null),
  });
};
