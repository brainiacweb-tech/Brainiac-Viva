"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteRoomAsAdmin } from "@/app/(app)/admin/actions";
import { Button } from "@/components/ui/button";

export function DeleteRoomButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="icon"
      variant="ghost"
      className="text-danger"
      aria-label={`Delete room ${name}`}
      disabled={pending}
      onClick={() =>
        confirm(`Delete the room "${name}"? Its members, question bank and live gradings go with it. Students keep their projects and scores.`) &&
        start(async () => {
          const r = await deleteRoomAsAdmin(id);
          if (!r.ok) alert(r.error);
          router.refresh();
        })
      }
    >
      <Trash2 />
    </Button>
  );
}
