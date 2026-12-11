"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, CircleHelp, BookOpenCheck, Building2, FolderOpen, Gavel, HeartPulse, Home, LineChart, Megaphone, School, ScrollText, Settings, ShieldCheck, SlidersHorizontal, TrendingUp, Users, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/brand/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { NavIcon, NavItem } from "./nav-config";

const ICONS: Record<NavIcon, LucideIcon> = {
  guide: CircleHelp,
  home: Home,
  project: FolderOpen,
  coach: BookOpenCheck,
  defend: Gavel,
  progress: LineChart,
  rooms: School,
  admin: ShieldCheck,
  settings: Settings,
  users: Users,
  usage: BarChart3,
  institutions: Building2,
  analytics: TrendingUp,
  sessions: Activity,
  announcements: Megaphone,
  platform: SlidersHorizontal,
  audit: ScrollText,
  health: HeartPulse,
};

export { ICONS as NAV_ICONS };

interface Props {
  nav: NavItem[];
  user: { name: string; avatar: string | null; roleLabel: string };
  children: React.ReactNode;
}

export function AppShell({ nav, user, children }: Props) {
  const pathname = usePathname();
  // The most specific matching item wins, so "Overview" (/admin) isn't also lit up on /admin/users.
  const matches = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const activeHref = nav.filter((n) => matches(n.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const isActive = (href: string) => href === activeHref;
  const initials = user.name
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r bg-card/60 px-4 py-5 lg:flex">
        <Logo href="/home" className="px-2" />
        <nav aria-label="App" className="mt-8 flex flex-1 flex-col gap-1 overflow-y-auto">
          {nav.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-lg px-3 text-small font-medium transition",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <Icon className="size-[18px]" aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
          <Avatar>
            {user.avatar && <AvatarImage src={user.avatar} alt="" referrerPolicy="no-referrer" />}
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-small font-semibold">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.roleLabel}</p>
          </div>
          <Link href="/settings" className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-secondary" aria-label="Settings">
            <Settings className="size-4" />
          </Link>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/85 px-4 backdrop-blur lg:hidden">
          <Logo href="/home" />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link href="/settings" aria-label="Settings" className="rounded-full">
              <Avatar className="size-9">
                {user.avatar && <AvatarImage src={user.avatar} alt="" referrerPolicy="no-referrer" />}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </Link>
          </div>
        </header>

        <main id="main" className="mx-auto w-full min-w-0 max-w-5xl flex-1 has-[[data-wide]]:max-w-7xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12 lg:pt-10">
          {children}
        </main>

        {/* Mobile bottom tabs */}
        <nav aria-label="App" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur lg:hidden">
          <ul className="mx-auto flex max-w-md justify-around px-1 pt-1">
            {(nav.some((n) => n.mobile) ? nav.filter((n) => n.mobile) : nav).slice(0, 5).map((item) => {
              const Icon = ICONS[item.icon];
              const active = isActive(item.href);
              return (
                <li key={item.href} className="flex-1">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg text-[0.7rem] font-medium", active ? "text-primary" : "text-muted-foreground")}
                  >
                    <span className={cn("grid h-7 w-12 place-items-center rounded-full transition", active && "bg-primary/12")}>
                      <Icon className="size-5" aria-hidden />
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
