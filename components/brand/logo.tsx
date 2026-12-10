import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  // A lectern/podium with a speech arc: "defense hall" mark
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#6E1630" />
      <path d="M9 23h14l-2-8H11z" fill="#FAF7F2" />
      <rect x="8" y="23" width="16" height="2.4" rx="1.2" fill="#FAF7F2" />
      <path d="M11.5 11.5a6.5 6.5 0 0 1 9 0" stroke="#F2A900" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M13.8 13.6a3.2 3.2 0 0 1 4.4 0" stroke="#F2A900" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-lg", className)} aria-label="Brainiac Viva home">
      <LogoMark />
      <span className="font-display text-[1.05rem] font-semibold tracking-tight">
        Brainiac <span className="text-primary">Viva</span>
      </span>
    </Link>
  );
}
