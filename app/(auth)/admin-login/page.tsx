import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AdminLoginForm } from "@/components/auth/admin-login-form";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return (
    <main id="main" className="hall-bg flex min-h-dvh flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm">
        <Logo className="mb-10" />
        <h1 className="flex items-center gap-2 text-[1.75rem] font-semibold leading-tight">
          <ShieldCheck className="size-7 text-primary" aria-hidden /> Admin sign-in
        </h1>
        <p className="mt-2 text-muted-foreground">For Brainiac Viva administrators only.</p>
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
