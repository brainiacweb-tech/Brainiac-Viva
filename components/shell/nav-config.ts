import type { UserRole } from "@/lib/types/db";

export type NavIcon = "home" | "project" | "coach" | "defend" | "progress" | "rooms" | "admin" | "settings";
export interface NavItem {
  href: string;
  label: string;
  icon: NavIcon;
}

export function navFor(role: UserRole | null): NavItem[] {
  if (role === "lecturer") {
    return [
      { href: "/home", label: "Home", icon: "home" },
      { href: "/lecturer/rooms", label: "Rooms", icon: "rooms" },
      { href: "/progress", label: "Cohort", icon: "progress" },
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
  if (role === "admin") student.push({ href: "/admin", label: "Admin", icon: "admin" });
  return student;
}
