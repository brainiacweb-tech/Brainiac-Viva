"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

/** Calls the coach API for one section, then refreshes the server data. */
export function useGenerate(projectId: string) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const generate = async (section: string) => {
    setBusy(section);
    setError(null);
    try {
      const res = await fetch(`/api/coach/${projectId}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ section }) });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error ?? "Couldn't generate this section. Try again.");
      }
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  };
  return { busy, error, generate };
}
