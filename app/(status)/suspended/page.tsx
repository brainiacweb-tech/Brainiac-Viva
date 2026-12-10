import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Ban, LogOut } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { getCurrentProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Account suspended", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SuspendedPage() {
  const current = await getCurrentProfile();
  if (!current) redirect("/login");
  if (!current.profile.suspended_at) redirect("/home");
  return (
    <main id="main" className="hall-bg flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-md text-center">
        <Logo className="mb-10 justify-center" />
        <div className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-danger/10 text-danger">
          <Ban className="size-7" aria-hidden />
        </div>
        <h1 className="text-[1.75rem] font-semibold leading-tight">This account is suspended</h1>
        <p className="mt-3 text-muted-foreground">
          {current.profile.suspended_reason || "An administrator has paused access to this account."} If you think this is a mistake, contact the Brainiac Viva team at brainiactechhub.dev.
        </p>
        <form action="/auth/signout" method="post" className="mt-8">
          <Button type="submit" variant="outline">
            <LogOut /> Sign out
          </Button>
        </form>
      </div>
    </main>
  );
}
