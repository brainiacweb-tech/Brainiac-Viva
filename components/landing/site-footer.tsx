import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-small text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3">
          <LogoMark className="size-7" />
          <p>
            A BrainiacTech Hub product ·{" "}
            <a href="https://brainiactechhub.dev" className="font-medium text-foreground underline-offset-4 hover:underline" rel="noopener">
              brainiactechhub.dev
            </a>
          </p>
        </div>
        <nav aria-label="Legal" className="flex gap-5">
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/terms" className="hover:text-foreground">Terms</Link>
          <Link href="/demo" className="hover:text-foreground">Demo</Link>
        </nav>
      </div>
    </footer>
  );
}
