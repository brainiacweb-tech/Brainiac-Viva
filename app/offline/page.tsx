import { WifiOff } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";

export const dynamic = "force-static";

export default function OfflinePage() {
  return (
    <main id="main" className="hall-bg flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoMark className="size-12" />
      <WifiOff className="mt-8 size-8 text-muted-foreground" aria-hidden />
      <h1 className="mt-4 text-title font-semibold">You&apos;re offline</h1>
      <p className="mt-2 max-w-xs text-muted-foreground">
        The panel needs a connection to think. Check your data or Wi-Fi, then try again.
      </p>
      <a href="/home" className="mt-6 inline-flex h-11 items-center rounded-lg bg-primary px-5 font-medium text-primary-foreground">
        Try again
      </a>
    </main>
  );
}
