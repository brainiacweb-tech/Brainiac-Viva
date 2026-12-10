import Link from "next/link";
import { Code2, Globe } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";

const linkClass = "font-medium text-foreground underline-offset-4 hover:underline";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-small text-muted-foreground sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <LogoMark className="size-7 shrink-0" />
          <div className="space-y-2">
            <p className="flex gap-2">
              <Globe className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                A BrainiacTech Hub product ·{" "}
                <a href="https://brainiactechhub.dev" className={linkClass} rel="noopener">
                  brainiactechhub.dev
                </a>
              </span>
            </p>
            <p className="flex gap-2">
              <Code2 className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                Developed by{" "}
                <a href="https://franciskusi.dev" className={linkClass} rel="noopener">
                  Francis Kusi
                </a>
                , BSc Business Information Technology student
              </span>
            </p>
          </div>
        </div>
        <nav aria-label="Legal" className="flex gap-5 sm:pt-0.5">
          <Link href="/guide" className="inline-flex min-h-11 items-center hover:text-foreground">Guide</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-foreground">Privacy</Link>
          <Link href="/terms" className="inline-flex min-h-11 items-center hover:text-foreground">Terms</Link>
          <Link href="/demo" className="inline-flex min-h-11 items-center hover:text-foreground">Demo</Link>
        </nav>
      </div>
    </footer>
  );
}
