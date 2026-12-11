"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Activity, BarChart3, CircleHelp, BookOpenCheck, Building2, FolderOpen, Gavel, HeartPulse, Home, LineChart, Megaphone, Menu, X, School, ScrollText, Settings, ShieldCheck, SlidersHorizontal, TrendingUp, Users, type LucideIcon } from "lucide-react";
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
        <SidebarBody nav={nav} user={user} initials={initials} isActive={isActive} />
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/85 px-2 backdrop-blur lg:hidden">
          <div className="flex items-center gap-1">
            <MobileMenu nav={nav} user={user} initials={initials} isActive={isActive} />
            <Logo href="/home" />
          </div>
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

interface BodyProps {
  nav: NavItem[];
  user: Props["user"];
  initials: string;
  isActive: (href: string) => boolean;
  onNavigate?: () => void;
}

/** Sidebar contents (sections + account card), shared by the desktop sidebar and the phone menu. */
function SidebarBody({ nav, user, initials, isActive, onNavigate }: BodyProps) {
  return (
    <>
        <nav aria-label="Sections" className="-mx-1 mt-6 flex flex-1 flex-col gap-1 overflow-y-auto px-1">
        {nav.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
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
        <Link href="/settings" onClick={onNavigate} className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-secondary" aria-label="Settings">
          <Settings className="size-4" />
        </Link>
      </div>
    </>
  );
}

/** Phone and tablet: a menu button that slides the full sidebar in from the left. */
function MobileMenu(props: Omit<BodyProps, "onNavigate">) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" aria-label="Open menu" className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground">
          <Menu className="size-5" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="safe-bottom fixed inset-y-0 left-0 z-50 flex w-[82vw] max-w-[300px] flex-col border-r bg-card px-4 pb-4 pt-4 shadow-2xl outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:animate-in data-[state=open]:slide-in-from-left lg:hidden"
        >
          <div className="flex items-center justify-between">
            <Logo href="/home" className="px-2" />
            <Dialog.Close className="grid size-10 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Close menu">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <SidebarBody {...props} onNavigate={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
