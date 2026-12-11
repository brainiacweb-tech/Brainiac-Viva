"use client";

import { useEffect } from "react";
import { describe, reportError } from "@/lib/report-error";

/** Reports uncaught browser errors and unhandled promise rejections to the admin error log. */
export function ErrorReporter() {
  useEffect(() => {
    const onError = (e: ErrorEvent) => reportError(e.error ? describe(e.error) : e.message, { source: e.filename });
    const onRejection = (e: PromiseRejectionEvent) => reportError(describe(e.reason));
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
