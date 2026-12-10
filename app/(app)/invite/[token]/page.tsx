import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { AcceptInvite } from "@/components/project/accept-invite";
import { getCurrentProfile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Join a project group" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const me = await getCurrentProfile();
  if (!me) redirect(`/login?next=${encodeURIComponent(`/invite/${token}`)}`);
  if (!/^[a-f0-9]{20,100}$/.test(token)) return <Invalid />;

  // Read only the project title and inviter's name for this token: not the project's documents.
  const admin = createAdminClient();
  const { data: inv } = await admin
    .from("project_invites")
    .select("project_id, expires_at, projects(title), profiles:created_by(full_name)")
    .eq("token", token)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!inv) return <Invalid />;
  const title = (inv.projects as unknown as { title: string } | null)?.title ?? "a project";
  const by = (inv.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "A classmate";

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center">
      <span className="grid size-16 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Users className="size-8" aria-hidden />
      </span>
      <h1 className="mt-6 text-title font-semibold">Join your project group</h1>
      <p className="mt-2 text-muted-foreground">
        {by} invited you to rehearse <span className="font-semibold text-foreground">{title}</span> together. You&apos;ll share the project documents; your scores stay your own.
      </p>
      <AcceptInvite token={token} />
    </div>
  );
}

function Invalid() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-title font-semibold">This invite link has expired</h1>
      <p className="mt-2 text-muted-foreground">Invite links work for 14 days. Ask your group for a new one.</p>
    </div>
  );
}
