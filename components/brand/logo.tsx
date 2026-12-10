import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Brand mark: a student speaking at the podium, a saffron speech bubble (the panel's question / your answer),
 * and the panel's arc below. Same drawing as public/icons/icon.svg; keep them in sync.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-8 shrink-0", className)} aria-hidden>
      <rect width="64" height="64" rx="15" fill="#6E1630" />
      <g transform="translate(-2 -1)">
        <path
          d="M40 9h12a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5h-7l-6 5 1-5a5 5 0 0 1-5-5v-6a5 5 0 0 1 5-5z"
          fill="#F2A900"
        />
        <circle cx="40.5" cy="17" r="2" fill="#6E1630" />
        <circle cx="46" cy="17" r="2" fill="#6E1630" />
        <circle cx="51.5" cy="17" r="2" fill="#6E1630" />
        <circle cx="26" cy="21.5" r="6" fill="#FAF7F2" />
        <path d="M15.5 39v-.5a10.5 8.5 0 0 1 21 0v.5z" fill="#FAF7F2" />
        <g fill="#FAF7F2" stroke="#6E1630" strokeWidth="2.5" strokeLinejoin="round" paintOrder="stroke">
          <path d="M16.5 39.5h19l-1.4 11h-16.2z" />
          <rect x="12" y="35.5" width="28" height="4.5" rx="2.25" />
        </g>
        <path d="M12 56.5Q32 50.5 52 56.5" fill="none" stroke="#F2A900" strokeWidth="3.6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-lg", className)} aria-label="Brainiac Viva home">
      <LogoMark className="size-9" />
      <span className="whitespace-nowrap font-display text-[1.05rem] font-semibold tracking-tight">
        Brainiac <span className="text-primary">Viva</span>
      </span>
    </Link>
  );
}
