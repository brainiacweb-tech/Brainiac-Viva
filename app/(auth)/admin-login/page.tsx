import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/auth/admin-login-form";
import { Logo } from "@/components/brand/logo";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  // Already signed in: admins go straight to the admin page; anyone else can still sign in here to switch accounts.
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const user = claimsData?.claims?.sub ? { id: claimsData.claims.sub, email: claimsData.claims.email as string | undefined } : null;
  let signedInAs: string | null = null;
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "admin") redirect("/admin");
    signedInAs = user.email ?? "another account";
  }
  return (
    <main id="main" className="hall-bg flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <Logo className="mb-10" />
        <h1 className="flex items-center gap-2 text-[1.75rem] font-semibold leading-tight">
          <ShieldCheck className="size-7 text-primary" aria-hidden /> Admin sign-in
        </h1>
        <p className="mt-2 text-muted-foreground">For Brainiac Viva administrators only.</p>
        {signedInAs && (
          <p className="mt-4 rounded-lg border bg-card px-4 py-3 text-small text-muted-foreground">
            You&apos;re signed in as <span className="font-medium text-foreground">{signedInAs}</span>. Signing in here switches to the admin account.
          </p>
        )}
        <AdminLoginForm />
        <p className="mt-8 text-center text-small text-muted-foreground">
          Student or lecturer?{" "}
          <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Continue with Google
          </Link>
        </p>
      </div>
    </main>
  );
}
