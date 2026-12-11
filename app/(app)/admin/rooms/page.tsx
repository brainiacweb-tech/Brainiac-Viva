import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardCheck, Gavel, School, Users } from "lucide-react";
import { fmtDate, Stat } from "@/components/admin/bits";
import { DeleteRoomButton } from "@/components/admin/delete-room-button";
import { PageHeader } from "@/components/shell/page-header";
import { Section, SectionContent, SectionHeader, SectionTitle } from "@/components/ui/section";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Defense Rooms" };
export const dynamic = "force-dynamic";

export default async function AdminRoomsPage() {
  const admin = createAdminClient();
  const [{ data: rooms }, { data: members }, { data: sessions }, { data: grades }, { data: questions }] = await Promise.all([
    admin.from("rooms").select("id, name, join_code, created_at, lecturer_id, profiles!rooms_lecturer_id_fkey(full_name, email)").order("created_at", { ascending: false }).limit(1000),
    admin.from("room_members").select("room_id, share_scores").limit(50000),
    admin.from("defense_sessions").select("room_id").not("room_id", "is", null).limit(50000),
    admin.from("live_gradings").select("room_id, final").limit(50000),
    admin.from("room_questions").select("room_id").limit(50000),
  ]);
  const countBy = <T extends { room_id: unknown }>(rows: T[] | null, pred: (r: T) => boolean = () => true) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) if (pred(r)) m.set(r.room_id as string, (m.get(r.room_id as string) ?? 0) + 1);
    return m;
  };
  const mem = countBy(members);
  const sharing = countBy(members, (r) => Boolean((r as { share_scores: boolean }).share_scores));
  const sess = countBy(sessions);
  const graded = countBy(grades, (r) => Boolean((r as { final: unknown }).final));
  const qs = countBy(questions);

  return (
    <>
      <PageHeader icon={School} title="Defense Rooms" description="Every lecturer's room, with its size and activity. Delete a room only if it's spam or abandoned: members keep their own projects and scores." />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={School} label="Rooms" value={rooms?.length ?? 0} />
        <Stat icon={Users} label="Room members" value={members?.length ?? 0} sub={`${(members ?? []).filter((m) => m.share_scores).length} share their scores`} />
        <Stat icon={Gavel} label="Room mock defenses" value={sessions?.length ?? 0} />
        <Stat icon={ClipboardCheck} label="Live gradings saved" value={(grades ?? []).filter((g) => g.final).length} sub={`${grades?.length ?? 0} started`} />
      </div>
      <Section>
        <SectionHeader>
          <SectionTitle className="text-body">All rooms</SectionTitle>
        </SectionHeader>
        <SectionContent>
          {!rooms?.length ? (
            <p className="text-small text-muted-foreground">No lecturer has created a room yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="stack-table w-full text-small md:min-w-[760px]">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-2 font-medium">Room</th>
                    <th scope="col" className="py-2 font-medium">Lecturer</th>
                    <th scope="col" className="py-2 text-right font-medium">Members</th>
                    <th scope="col" className="py-2 text-right font-medium">Defenses</th>
                    <th scope="col" className="py-2 text-right font-medium">Graded</th>
                    <th scope="col" className="py-2 text-right font-medium">Own questions</th>
                    <th scope="col" className="py-2 font-medium">Created</th>
                    <th scope="col" className="py-2"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rooms.map((r) => {
                    const l = r.profiles as unknown as { full_name: string | null; email: string | null } | null;
                    const id = r.id as string;
                    return (
                      <tr key={id}>
                        <td data-stack="title" className="py-2.5">
                          <p className="font-medium">{r.name as string}</p>
                          <p className="font-mono text-xs text-muted-foreground">{r.join_code as string}</p>
                        </td>
                        <td data-label="Lecturer" className="py-2.5">
                          <Link href={`/admin/users/${r.lecturer_id}`} className="underline-offset-2 hover:underline">
                            {l?.full_name ?? l?.email ?? "Unknown"}
                          </Link>
                        </td>
                        <td data-label="Members" className="py-2.5 text-right tabular-nums">
                          <span>
                            {mem.get(id) ?? 0}
                            <span className="block text-xs text-muted-foreground">{sharing.get(id) ?? 0} sharing</span>
                          </span>
                        </td>
                        <td data-label="Defenses" className="py-2.5 text-right tabular-nums">{sess.get(id) ?? 0}</td>
                        <td data-label="Graded" className="py-2.5 text-right tabular-nums">{graded.get(id) ?? 0}</td>
                        <td data-label="Own questions" className="py-2.5 text-right tabular-nums">{qs.get(id) ?? 0}</td>
                        <td data-label="Created" className="py-2.5 text-xs text-muted-foreground">{fmtDate(r.created_at as string)}</td>
                        <td data-stack="actions" className="py-2.5 text-right">
                          <DeleteRoomButton id={id} name={r.name as string} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SectionContent>
      </Section>
    </>
  );
}
