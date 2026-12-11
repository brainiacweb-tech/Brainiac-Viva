"use client";
import { useState } from "react";
import { Check, Copy, ExternalLink, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Shown on /login inside WhatsApp, Instagram and other in-app browsers, where Google blocks sign-in. */
export function InAppBrowserNotice({ android }: { android: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked: the instructions still apply */
    }
  }

  function openInChrome() {
    const { host, pathname, search } = window.location;
    window.location.href = `intent://${host}${pathname}${search}#Intent;scheme=https;package=com.android.chrome;end`;
  }

  return (
    <div role="alert" className="mt-6 rounded-lg border border-warning/40 bg-warning/10 p-4 text-small">
      <p className="flex items-center gap-2 font-semibold">
        <TriangleAlert className="size-4 shrink-0 text-warning" aria-hidden />
        Open this page in your browser to sign in
      </p>
      <p className="mt-1.5 text-muted-foreground">
        Google blocks sign-in inside apps like WhatsApp and Instagram. Tap the menu (⋮ or ···) and choose{" "}
        <span className="font-medium text-foreground">Open in browser</span>, or copy the link into {android ? "Chrome" : "Safari"}.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {android && (
          <Button type="button" size="sm" className="h-10" onClick={openInChrome}>
            <ExternalLink /> Open in Chrome
          </Button>
        )}
        <Button type="button" size="sm" variant="outline" className="h-10" onClick={copy}>
          {copied ? <Check /> : <Copy />} {copied ? "Link copied" : "Copy link"}
        </Button>
      </div>
    </div>
  );
}
