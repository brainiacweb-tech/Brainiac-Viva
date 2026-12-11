"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Ban, Check, Crown, RotateCcw, ShieldCheck, Trash2, X } from "lucide-react";
import { deleteUserAsAdmin, setLecturerStatus, setUserPro, setUserRole, suspendUser, unsuspendUser } from "@/app/(app)/admin/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionHeader, SectionTitle } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

interface U {
  id: string;
  name: string;
  email: string;
  role: "student" | "lecturer" | "admin" | null;
  lecturerStatus: "pending" | "approved" | "rejected" | null;
  isPro: boolean;
  suspended: boolean;
  isMe: boolean;
}

export function UserActions({ user }: { user: U }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string, after?: () => void) =>
    start(async () => {
      setError(null);
      setDone(null);
      const r = await fn();
      if (!r.ok) return setError(r.error ?? "Something went wrong.");
      setDone(msg);
      after?.();
      router.refresh();
    });

  if (user.role === "admin") {
    return (
      <Section>
        <SectionHeader>
          <SectionTitle className="flex items-center gap-2 text-body">
            <ShieldCheck className="size-4" aria-hidden /> Admin account
          </SectionTitle>
        </SectionHeader>
        <SectionContent className="text-small text-muted-foreground">
          Admin accounts can&apos;t be changed from the dashboard{user.isMe ? ", including your own" : ""}, so nobody gets locked out by mistake. Use the SQL editor in Supabase if you really need to.
        </SectionContent>
      </Section>
    );
  }

  return (
    <Section>
      <SectionHeader>
        <SectionTitle className="text-body">Actions</SectionTitle>
      </SectionHeader>
      <SectionContent className="space-y-5">
        {error && <Alert tone="error">{error}</Alert>}
        {done && <Alert tone="success">{done}</Alert>}

        {user.role && (
          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <NativeSelect
              id="role"
              value={user.role}
              disabled={pending}
              onChange={(e) => {
                const next = e.target.value as "student" | "lecturer";
                if (confirm(`Make ${user.name} a ${next}?`)) run(() => setUserRole(user.id, next), `Now a ${next}.`);
              }}
            >
              <option value="student">Student</option>
              <option value="lecturer">Lecturer</option>
            </NativeSelect>
            {user.role === "lecturer" && (
              <div className="flex flex-wrap gap-2">
                {user.lecturerStatus !== "approved" && (
                  <Button size="sm" disabled={pending} onClick={() => run(() => setLecturerStatus(user.id, "approved"), "Lecturer approved.")}>
                    <Check /> Approve
                  </Button>
                )}
                {user.lecturerStatus !== "rejected" && (
                  <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setLecturerStatus(user.id, "rejected"), "Lecturer access removed.")}>
                    <X /> {user.lecturerStatus === "approved" ? "Revoke" : "Reject"}
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          <p className="text-small font-medium">Plan</p>
          <Button variant={user.isPro ? "outline" : "accent"} size="sm" disabled={pending} onClick={() => run(() => setUserPro(user.id, !user.isPro), user.isPro ? "Moved to Free." : "Pro granted.")}>
            <Crown /> {user.isPro ? "Remove Pro" : "Grant Pro"}
          </Button>
        </div>

        <div className="space-y-2 border-t pt-4">
          <p className="text-small font-medium">Access</p>
          {user.suspended ? (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => unsuspendUser(user.id), "Access restored.")}>
              <RotateCcw /> Unsuspend
            </Button>
          ) : (
            <>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (shown to them)" aria-label="Suspension reason" maxLength={300} />
              <Button
                size="sm"
                variant="destructive"
                disabled={pending}
                onClick={() => confirm(`Suspend ${user.name}? They'll be signed out and blocked until you unsuspend them.`) && run(() => suspendUser(user.id, reason), "Suspended.", () => setReason(""))}
              >
                <Ban /> Suspend
              </Button>
            </>
          )}
        </div>

        <div className="space-y-2 border-t pt-4">
          <p className="text-small font-medium text-danger">Delete account</p>
          <p className="text-xs text-muted-foreground">Permanent. Deletes their projects (for the whole group), documents, sessions and scores. Type their email to confirm.</p>
          <Input value={confirmEmail} onChange={(e) => setConfirmEmail(e.target.value)} placeholder={user.email} aria-label="Type the user's email to confirm deletion" />
          <Button
            size="sm"
            variant="destructive"
            disabled={pending || confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()}
            onClick={() => run(() => deleteUserAsAdmin(user.id, confirmEmail), "Account deleted.", () => router.push("/admin/users"))}
          >
            <Trash2 /> Delete permanently
          </Button>
        </div>
      </SectionContent>
    </Section>
  );
}
