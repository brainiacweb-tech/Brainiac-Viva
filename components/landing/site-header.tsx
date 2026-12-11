import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/brand/theme-toggle";
import { Button } from "@/components/ui/button";
import { SiteMobileMenu } from "./site-mobile-menu";

// Root-relative so the section links also work from /guide, /demo, /privacy and /terms.
export const SITE_NAV: [href: string, label: string][] = [
  ["/#how", "How it works"],
  ["/#students", "Students"],
  ["/#lecturers", "Lecturers"],
  ["/#faq", "FAQ"],
  ["/guide", "Guide"],
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-transparent bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/65">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 text-small lg:flex">
          {SITE_NAV.map(([href, label]) => (
            <a key={href} href={href} className="whitespace-nowrap rounded-md px-3 py-2 text-muted-foreground transition hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <div className="hidden lg:block">
            <ThemeToggle />
          </div>
          <Button asChild variant="ghost" size="sm" className="hidden h-11 lg:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          {/* Below 360px there is no room beside the logo; the menu carries it instead. */}
          <Button asChild size="sm" className="hidden h-11 min-[360px]:inline-flex">
            <Link href="/login">Get started</Link>
          </Button>
          <SiteMobileMenu nav={SITE_NAV} />
        </div>
      </div>
    </header>
  );
}
