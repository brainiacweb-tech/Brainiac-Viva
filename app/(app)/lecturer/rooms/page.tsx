import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, Plus, School } from "lucide-react";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Section, SectionContent, SectionDescription, SectionHeader, SectionTitle } from "@/components/ui/section";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createRoom } from "@/app/(app)/lecturer/actions";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Defense Rooms" };

export default async function RoomsPage() {
  const { profile, userId } = await requireProfile();
  if (profile.role !== "lecturer" && profile.role !== "admin") redirect("/home");
  if (profile.role === "lecturer" && profile.lecturer_status !== "approved") redirect("/home");
  const supabase = await createClient();
  const { data: rooms } = await supabase.from("rooms").select("id, name, join_code, created_at, room_members(count)").eq("lecturer_id", userId).order("created_at", { ascending: false });

  return (
    <>
      <PageHeader icon={School} title="Defense Rooms" description="One room per cohort. Students join with the code and choose whether to share their scores." />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {!rooms?.length && <p className="rounded-xl border border-dashed p-6 text-center text-muted-foreground">No rooms yet. Create your first one for this year&apos;s defenses.</p>}
          {rooms?.map((r) => (
            <Link key={r.id} href={`/lecturer/rooms/${r.id}`} className="flex items-center gap-4 rounded-xl border bg-card p-4 hover:border-primary/50">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{r.name}</p>
                <p className="text-small text-muted-foreground">
                  Code <span className="font-mono font-semibold text-foreground">{r.join_code}</span> · {(r.room_members as unknown as { count: number }[])[0]?.count ?? 0} students
                </p>
              </div>
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            </Link>
          ))}
        </div>
        <Section>
          <SectionHeader>
            <SectionTitle className="text-body">New room</SectionTitle>
            <SectionDescription>You can change the rubric, panel and question bank after creating it.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <form action={async (fd) => { "use server"; await createRoom(fd); }} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Room name</Label>
                <Input id="name" name="name" required minLength={3} maxLength={80} placeholder="BIT 400, 2027 Defenses" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="time_limit">Presentation time limit (minutes)</Label>
                <Input id="time_limit" name="time_limit" type="number" min={5} max={90} defaultValue={15} />
              </div>
              <Button type="submit" className="w-full">
                <Plus /> Create room
              </Button>
            </form>
          </SectionContent>
        </Section>
      </div>
    </>
  );
}
