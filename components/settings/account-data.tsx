"use client";
import { useState, useTransition } from "react";
import { Download, Loader2, Trash2 } from "lucide-react";
import { deleteAccount } from "@/app/(app)/settings/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AccountData() {
  const [confirming, setConfirming] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section className="space-y-4 rounded-xl border bg-card p-5">
      <div>
        <h2 className="font-medium">Your data</h2>
        <p className="mt-1 text-small text-muted-foreground">Download a copy of everything, or delete your account with all your documents, sessions and scores.</p>
      </div>
      <Button asChild variant="outline">
        <a href="/api/account/export" download>
          <Download /> Export my data (JSON)
        </a>
      </Button>
      {!confirming ? (
        <Button variant="ghost" className="text-danger" onClick={() => setConfirming(true)}>
          <Trash2 /> Delete my account
        </Button>
      ) : (
        <div className="space-y-2 rounded-lg border border-danger/40 bg-danger/5 p-3">
          <p className="text-small">
            This permanently deletes your account, every project you own (for your whole group), all uploaded documents, sessions and scores. It can&apos;t be undone. Type <strong>DELETE</strong> to confirm.
          </p>
          <Input value={text} onChange={(e) => setText(e.target.value)} aria-label="Type DELETE to confirm" />
          {error && <Alert tone="error">{error}</Alert>}
          <div className="flex gap-2">
            <Button
              variant="destructive"
              disabled={pending || text.trim().toUpperCase() !== "DELETE"}
              onClick={() =>
                start(async () => {
                  const r = await deleteAccount(text);
                  if (!r.ok) return setError(r.error ?? "Something went wrong.");
                  window.location.href = "/";
                })
              }
            >
              {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete everything
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
