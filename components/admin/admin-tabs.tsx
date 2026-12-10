"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ICONS } from "@/components/shell/app-shell";
import { ADMIN_NAV } from "@/components/shell/nav-config";
import { cn } from "@/lib/utils";

/** Section switcher for admin pages on phones and tablets (the sidebar covers desktop). */
export function AdminTabs() {
  const pathname = usePathname();
  const items = ADMIN_NAV.filter((n) => n.href.startsWith("/admin"));
  const active = items.filter((n) => pathname === n.href || pathname.startsWith(`${n.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav aria-label="Admin sections" className="-mx-4 mb-5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:hidden">
      <ul className="flex w-max gap-2">
        {items.map((n) => {
          const Icon = NAV_ICONS[n.icon];
          const on = n.href === active;
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={on ? "page" : undefined}
                className={cn("flex h-10 items-center gap-2 rounded-full border px-3.5 text-small font-medium", on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}
              >
                <Icon className="size-4" aria-hidden />
                {n.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
