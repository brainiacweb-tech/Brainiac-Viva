import type { UserRole } from "@/lib/types/db";

export type NavIcon = "home" | "project" | "coach" | "defend" | "progress" | "rooms" | "admin" | "settings" | "users" | "usage" | "institutions";
export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
}

export function navFor(role: UserRole | null): NavItem[] {
  if (role === "admin") {
    return [
      { href: "/admin", label: "Overview", icon: "admin" },
      { href: "/admin/users", label: "Users", icon: "users" },
      { href: "/admin/usage", label: "Usage", icon: "usage" },
      { href: "/admin/institutions", label: "Institutions", icon: "institutions" },
      { href: "/settings", label: "Settings", icon: "settings" },
    ];
  }
  if (role === "lecturer") {
    return [
      { href: "/home", label: "Home", icon: "home" },
      { href: "/lecturer/rooms", label: "Rooms", icon: "rooms" },
      { href: "/settings", label: "Settings", icon: "settings" },
    ];
  }
  const student: NavItem[] = [
    { href: "/home", label: "Home", icon: "home" },
    { href: "/project", label: "Project", icon: "project" },
    { href: "/coach", label: "Coach", icon: "coach" },
    { href: "/defend", label: "Defend", icon: "defend" },
    { href: "/progress", label: "Progress", icon: "progress" },
  ];
  return student;
}
