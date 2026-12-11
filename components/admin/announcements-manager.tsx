"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, EyeOff, Send, Trash2 } from "lucide-react";
import { createAnnouncement, deleteAnnouncement, setAnnouncementActive } from "@/app/(app)/admin/actions";
import { AnnouncementBanner } from "@/components/shell/announcement-banner";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionHeader, SectionTitle } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

type Tone = "info" | "success" | "warning";
type Audience = "all" | "students" | "lecturers";
export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  tone: Tone;
  audience: Audience;
  active: boolean;
  endsAt: string | null;
  createdAt: string;
}

const AUD: Record<Audience, string> = { all: "Everyone", students: "Students", lecturers: "Lecturers" };

export function AnnouncementsManager({ items }: { items: AnnouncementItem[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tone, setTone] = useState<Tone>("info");
  const [audience, setAudience] = useState<Audience>("all");
  const [days, setDays] = useState("7");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) return setError(r.error ?? "Something went wrong.");
      after?.();
      router.refresh();
    });

  const live = (a: AnnouncementItem) => a.active && (!a.endsAt || new Date(a.endsAt) > new Date());

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
      <Section className="h-fit">
        <SectionHeader>
          <SectionTitle className="text-body">New announcement</SectionTitle>
        </SectionHeader>
        <SectionContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="a-title">Title</Label>
            <Input id="a-title" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. New: Group Mode is live" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="a-body">Message (optional)</Label>
            <Textarea id="a-body" rows={3} maxLength={600} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-2">
            <div className="space-y-1.5">
              <Label htmlFor="a-tone">Style</Label>
              <NativeSelect id="a-tone" value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
                <option value="info">Info</option>
                <option value="success">Good news</option>
                <option value="warning">Warning</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-aud">Who sees it</Label>
              <NativeSelect id="a-aud" value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                <option value="all">Everyone</option>
                <option value="students">Students</option>
                <option value="lecturers">Lecturers</option>
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="a-days">Show for</Label>
              <NativeSelect id="a-days" value={days} onChange={(e) => setDays(e.target.value)}>
                <option value="1">1 day</option>
                <option value="3">3 days</option>
                <option value="7">1 week</option>
                <option value="30">1 month</option>
                <option value="0">Until hidden</option>
              </NativeSelect>
            </div>
          </div>
          {title.trim().length >= 3 && (
            <div>
              <p className="mb-1.5 text-xs text-muted-foreground">Preview</p>
              <AnnouncementBanner items={[{ id: "preview", title, body, tone }]} preview />
            </div>
          )}
          {error && <Alert tone="error">{error}</Alert>}
          <Button
            disabled={pending || title.trim().length < 3}
            onClick={() =>
              run(
                () => createAnnouncement({ title, body, tone, audience, endsAt: days === "0" ? null : new Date(Date.now() + Number(days) * 86_400_000).toISOString() }),
                () => {
                  setTitle("");
                  setBody("");
                },
              )
            }
          >
            <Send /> Publish
          </Button>
        </SectionContent>
      </Section>

      <Section>
        <SectionHeader>
          <SectionTitle className="text-body">All announcements</SectionTitle>
        </SectionHeader>
        <SectionContent>
          {items.length === 0 ? (
            <p className="text-small text-muted-foreground">None yet.</p>
          ) : (
            <ul className="divide-y">
              {items.map((a) => (
                <li key={a.id} className="flex flex-wrap items-start gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{a.title}</p>
                    {a.body && <p className="text-small text-muted-foreground">{a.body}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">
                      <span className={live(a) ? "font-medium text-success" : ""}>{live(a) ? "Live" : a.active ? "Expired" : "Hidden"}</span> · {AUD[a.audience]} · {a.tone}
                      {a.endsAt ? ` · until ${new Date(a.endsAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" className="h-9" disabled={pending} onClick={() => run(() => setAnnouncementActive(a.id, !a.active))}>
                      {a.active ? <EyeOff /> : <Eye />} {a.active ? "Hide" : "Show"}
                    </Button>
                    <Button size="icon" variant="ghost" className="size-9 text-danger" aria-label={`Delete ${a.title}`} disabled={pending} onClick={() => confirm("Delete this announcement?") && run(() => deleteAnnouncement(a.id))}>
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionContent>
      </Section>
    </div>
  );
}
