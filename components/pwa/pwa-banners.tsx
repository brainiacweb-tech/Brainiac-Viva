"use client";
import { useEffect, useState } from "react";
import { Download, WifiOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** "You're offline" strip and a dismissible install prompt (Android/desktop Chrome). */
export function PwaBanners() {
  const [offline, setOffline] = useState(false);
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      if (localStorage.getItem("bv_install_dismissed")) return;
      setInstall(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      window.removeEventListener("beforeinstallprompt", onPrompt);
    };
  }, []);

  return (
    <>
      {offline && (
        <div role="status" className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-warning px-4 py-2 text-small font-medium text-black">
          <WifiOff className="size-4" aria-hidden /> You&apos;re offline. Your work is safe; the panel will be back when your data is.
        </div>
      )}
      {install && !offline && (
        <div className="fixed inset-x-3 bottom-24 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl border bg-card p-3 shadow-lg md:bottom-6">
          <Download className="size-5 shrink-0 text-primary" aria-hidden />
          <p className="flex-1 text-small">Install Brainiac Viva for quick, full-screen practice.</p>
          <Button
            size="sm"
            onClick={async () => {
              await install.prompt();
              setInstall(null);
            }}
          >
            Install
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Dismiss"
            onClick={() => {
              localStorage.setItem("bv_install_dismissed", "1");
              setInstall(null);
            }}
          >
            <X />
          </Button>
        </div>
      )}
    </>
  );
}
