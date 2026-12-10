import type { UserRole } from "@/lib/types/db";

export type NavIcon =
  | "home" | "project" | "coach" | "defend" | "progress" | "rooms" | "admin" | "settings" | "users" | "usage" | "institutions"
  | "analytics" | "sessions" | "announcements" | "platform" | "audit" | "health" | "guide";
export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
  /** Shown in the phone bottom bar (max 5). Admin pages also have their own section switcher. */
  mobile?: boolean;
}

export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "admin", mobile: true },
  { href: "/admin/users", label: "Users", icon: "users", mobile: true },
  { href: "/admin/analytics", label: "Analytics", icon: "analytics", mobile: true },
  { href: "/admin/usage", label: "AI usage", icon: "usage" },
  { href: "/admin/sessions", label: "Sessions", icon: "sessions" },
  { href: "/admin/rooms", label: "Rooms", icon: "rooms" },
  { href: "/admin/announcements", label: "Announcements", icon: "announcements" },
  { href: "/admin/institutions", label: "Institutions", icon: "institutions" },
  { href: "/admin/platform", label: "Platform", icon: "platform", mobile: true },
  { href: "/admin/audit", label: "Audit log", icon: "audit" },
  { href: "/admin/system", label: "System health", icon: "health" },
  { href: "/settings", label: "Settings", icon: "settings", mobile: true },
];

export function navFor(role: UserRole | null): NavItem[] {
  if (role === "admin") return ADMIN_NAV;
  if (role === "lecturer") {
    return [
      { href: "/home", label: "Home", icon: "home" },
      { href: "/lecturer/rooms", label: "Rooms", icon: "rooms" },
      { href: "/guide", label: "Guide", icon: "guide" },
      { href: "/settings", label: "Settings", icon: "settings" },
    ];
  }
  const student: NavItem[] = [
    { href: "/home", label: "Home", icon: "home" },
    { href: "/project", label: "Project", icon: "project" },
    { href: "/coach", label: "Coach", icon: "coach" },
    { href: "/defend", label: "Defend", icon: "defend" },
    { href: "/progress", label: "Progress", icon: "progress" },
    // Sidebar only: the phone bottom bar shows the first five. Phones reach the guide from Home and Settings.
    { href: "/guide", label: "Guide", icon: "guide" },
  ];
  return student;
}
