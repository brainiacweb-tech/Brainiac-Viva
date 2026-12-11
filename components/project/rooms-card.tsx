"use client";
import { useState, useTransition } from "react";
import { Loader2, LogIn, LogOut, School } from "lucide-react";
import { joinRoom, leaveRoom, setRoomConsent } from "@/app/(app)/project/room-actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export interface JoinedRoom {
  room_id: string;
  name: string;
  share_scores: boolean;
  share_transcripts: boolean;
}

export function RoomsCard({ projectId, rooms, initialCode }: { projectId: string; rooms: JoinedRoom[]; initialCode?: string }) {
  const [code, setCode] = useState(initialCode ?? "");
  const [share, setShare] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) return setError(r.error ?? "Something went wrong.");
      after?.();
    });

  return (
    <Section id="rooms">
      <SectionHeader>
        <SectionTitle className="flex items-center gap-2 text-body">
          <School className="size-5 text-primary" aria-hidden /> Defense Rooms
        </SectionTitle>
        <SectionDescription>Join your lecturer&apos;s room with its code. They never see your documents, and see scores only if you share them.</SectionDescription>
      </SectionHeader>
      <SectionContent className="space-y-4">
        {rooms.map((r) => (
          <div key={r.room_id} className="space-y-2 rounded-xl border bg-background/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium">{r.name}</p>
              <Button variant="ghost" size="sm" onClick={() => confirm(`Leave "${r.name}"?`) && run(() => leaveRoom(r.room_id))}>
                <LogOut /> Leave
              </Button>
            </div>
            <label className="flex min-h-11 items-center justify-between gap-3 text-small">
              Share my scores and readiness
              <Switch checked={r.share_scores} onCheckedChange={(v) => run(() => setRoomConsent(r.room_id, "share_scores", v))} />
            </label>
            <label className="flex min-h-11 items-center justify-between gap-3 text-small">
              Share my transcripts
              <Switch checked={r.share_transcripts} onCheckedChange={(v) => run(() => setRoomConsent(r.room_id, "share_transcripts", v))} />
            </label>
          </div>
        ))}
        <div className="space-y-2">
          <div className="flex gap-2">
            <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Join code" maxLength={10} aria-label="Room join code" className="font-mono tracking-widest" />
            <Button disabled={pending || code.trim().length < 4} onClick={() => run(() => joinRoom(code, projectId, share), () => setCode(""))}>
              {pending ? <Loader2 className="animate-spin" /> : <LogIn />} Join
            </Button>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="size-4 accent-[var(--primary)]" /> Share my scores with the lecturer (you can change this anytime)
          </label>
        </div>
        {error && <Alert tone="error">{error}</Alert>}
      </SectionContent>
    </Section>
  );
}
