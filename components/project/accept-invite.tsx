"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";
import { acceptInvite } from "@/app/(app)/project/group-actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="mt-6 w-full space-y-3">
      <Button
        size="lg"
        className="w-full"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await acceptInvite(token);
            if (!r.ok) return setError(r.error);
            router.push("/project");
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : <UserPlus />} Join the group
      </Button>
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}
