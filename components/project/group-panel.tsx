"use client";
import { useState, useTransition } from "react";
import { Check, Copy, Link2, Loader2, LogOut, MessageCircle, UserMinus, Users, Wand2 } from "lucide-react";
import { applySuggestedOwners, createInvite, leaveGroup, removeMember, setAreaOwner } from "@/app/(app)/project/group-actions";
import { Alert } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { NativeSelect } from "@/components/ui/native-select";
import { QUESTION_AREAS } from "@/lib/ai/prompts/shared";
import { areaStrength, suggestOwners, type MemberStats } from "@/lib/group";

export interface GroupMember extends MemberStats {
  avatar: string | null;
  member_role: string;
  sessions: number;
  avg_score: number | null;
}

interface Props {
  projectId: string;
  projectTitle: string;
  me: string;
  isOwner: boolean;
  members: GroupMember[];
  owners: Record<string, string>;
  teamReadiness: number;
}

const first = (n: string | null) => (n ?? "Member").split(" ")[0]!;
const initials = (n: string | null) =>
  (n ?? "?")
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function GroupPanel({ projectId, projectTitle, me, isOwner, members, owners, teamReadiness }: Props) {
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const solo = members.length < 2;

  const invite = () =>
    start(async () => {
      setError(null);
      const r = await createInvite(projectId);
      if (!r.ok) return setError(r.error);
      setLink(r.data!.url);
    });
  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? "Something went wrong.");
    });
  const suggestion = suggestOwners(members);

  return (
    <Section>
      <SectionHeader>
        <SectionTitle className="flex items-center gap-2">
          <Users className="size-5 text-primary" aria-hidden /> Your group
        </SectionTitle>
        <SectionDescription>{solo ? "Defending as a group? Invite your members. Each person gets their own sessions and scores." : `Team readiness ${teamReadiness}%. Each member's scores stay their own.`}</SectionDescription>
      </SectionHeader>
      <SectionContent className="space-y-5">
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center gap-3 rounded-xl border bg-background/60 p-3">
              <Avatar className="size-10">
                {m.avatar && <AvatarImage src={m.avatar} alt="" />}
                <AvatarFallback>{initials(m.full_name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-small font-medium">
                  {m.full_name ?? "Member"} {m.user_id === me && <span className="text-muted-foreground">(you)</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {m.sessions} session{m.sessions === 1 ? "" : "s"}
                  {m.last_score !== null ? ` · last ${m.last_score}/100` : ""}
                </p>
              </div>
              {m.member_role === "owner" && <Badge variant="outline">Owner</Badge>}
              {isOwner && m.user_id !== me && (
                <Button variant="ghost" size="icon" aria-label={`Remove ${m.full_name ?? "member"}`} onClick={() => confirm(`Remove ${first(m.full_name)} from the group?`) && run(() => removeMember(projectId, m.user_id))}>
                  <UserMinus />
                </Button>
              )}
            </li>
          ))}
        </ul>

        <div className="space-y-2">
          {link ? (
            <div className="space-y-2 rounded-xl border bg-secondary/40 p-3">
              <p className="text-xs text-muted-foreground">Share this link with your group. It works for 14 days; each person signs in with Google.</p>
              <p className="break-all rounded-md bg-background px-2 py-1.5 font-mono text-xs">{link}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={copy}>
                  {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
                </Button>
                <Button size="sm" variant="outline" asChild>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`Join our project "${projectTitle}" on Brainiac Viva so we can rehearse our defense together: ${link}`)}`} target="_blank" rel="noreferrer">
                    <MessageCircle /> Share on WhatsApp
                  </a>
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" onClick={invite} disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Link2 />} Create invite link
            </Button>
          )}
        </div>

        {!solo && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">Who answers what</p>
              <Button size="sm" variant="ghost" onClick={() => run(() => applySuggestedOwners(projectId, suggestion))} disabled={pending}>
                <Wand2 /> Use suggestion
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Suggested from each member&apos;s latest verdict scores. Anyone can reassign.</p>
            <ul className="mt-3 space-y-2">
              {QUESTION_AREAS.map((area) => {
                const owner = owners[area] ?? "";
                const sug = suggestion[area];
                return (
                  <li key={area} className="grid items-center gap-2 sm:grid-cols-[1fr_220px]">
                    <span className="text-small">
                      {area}
                      {sug && sug !== owner && <span className="ml-1 text-xs text-muted-foreground">· suggested: {first(members.find((m) => m.user_id === sug)?.full_name ?? null)}</span>}
                    </span>
                    <NativeSelect value={owner} aria-label={`Owner for ${area}`} onChange={(e) => e.target.value && run(() => setAreaOwner(projectId, area, e.target.value))}>
                      <option value="">Unassigned</option>
                      {members.map((m) => {
                        const s = areaStrength(m.last_criteria, area);
                        return (
                          <option key={m.user_id} value={m.user_id}>
                            {first(m.full_name)}
                            {s !== null ? ` (${Math.round(s)})` : ""}
                          </option>
                        );
                      })}
                    </NativeSelect>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {error && <Alert tone="error">{error}</Alert>}
        {!isOwner && (
          <Button variant="ghost" size="sm" onClick={() => confirm("Leave this group? Your own sessions stay in your history.") && run(() => leaveGroup(projectId))}>
            <LogOut /> Leave group
          </Button>
        )}
      </SectionContent>
    </Section>
  );
}
