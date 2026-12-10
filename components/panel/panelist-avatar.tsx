import { cn } from "@/lib/utils";
import type { PanelistId } from "@/lib/panel/panelists";

/**
 * Illustrated, friendly, fictional panelist avatars. Pure SVG — no photos, no real people.
 * Each has a distinct silhouette so they read well at 40px.
 */
export function PanelistAvatar({ id, className, title }: { id: PanelistId; className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-full", className)} role="img" aria-label={title ?? `${id} avatar`}>
      <defs>
        <clipPath id={`c-${id}`}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#c-${id})`}>
        {id === "mensah" && <Mensah />}
        {id === "owusu" && <Owusu />}
        {id === "asante" && <Asante />}
        {id === "external" && <External />}
      </g>
    </svg>
  );
}

function Mensah() {
  // Methodologist: short hair, rectangular glasses, navy blazer
  return (
    <>
      <rect width="64" height="64" fill="#dbe6fb" />
      <path d="M8 64c2-13 12-19 24-19s22 6 24 19z" fill="#1e3a8a" />
      <path d="M27 45l5 8 5-8z" fill="#f8fafc" />
      <rect x="27" y="36" width="10" height="9" rx="3" fill="#6b4226" />
      <ellipse cx="32" cy="28" rx="12" ry="13.5" fill="#7a4a2a" />
      <path d="M20 24c0-9 6-13 12-13s12 4 12 13c-3-4-7-5-12-5s-9 1-12 5z" fill="#1b1b1f" />
      <g fill="none" stroke="#1b1b1f" strokeWidth="1.6">
        <rect x="22.5" y="25" width="8" height="5.5" rx="1.2" />
        <rect x="33.5" y="25" width="8" height="5.5" rx="1.2" />
        <path d="M30.5 27h3" />
      </g>
      <path d="M28 35.5c2.5 1.6 5.5 1.6 8 0" stroke="#3b1d0e" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </>
  );
}

function Owusu() {
  // Big Picture: grey-flecked hair, kente-accent stole, warm smile
  return (
    <>
      <rect width="64" height="64" fill="#f4dfe5" />
      <path d="M8 64c2-13 12-19 24-19s22 6 24 19z" fill="#3a2a2e" />
      <path d="M22 47l6 17h-6zM42 47l-6 17h6z" fill="#f2a900" />
      <path d="M23 51h5M24 55h5M41 51h-5M40 55h-5" stroke="#6e1630" strokeWidth="1.6" />
      <rect x="27" y="36" width="10" height="9" rx="3" fill="#5a3520" />
      <ellipse cx="32" cy="28" rx="12" ry="13.5" fill="#5e3820" />
      <path d="M19.5 26c0-10 6-15 12.5-15S44.5 16 44.5 26c-1-5-3-7-5-8-2 2-5 3-7.5 3s-5.5-1-7.5-3c-2 1-4 3-5 8z" fill="#2b2b2e" />
      <g fill="#9a9a9f">
        <circle cx="25" cy="16" r="0.9" /><circle cx="31" cy="13.5" r="0.9" /><circle cx="37" cy="15" r="0.9" /><circle cx="41" cy="19" r="0.9" />
      </g>
      <circle cx="27" cy="28" r="1.4" fill="#1b1b1f" />
      <circle cx="37" cy="28" r="1.4" fill="#1b1b1f" />
      <path d="M27 34.5c3 3 7 3 10 0" stroke="#2a130a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </>
  );
}

function Asante() {
  // Technical: headwrap, round glasses, teal top
  return (
    <>
      <rect width="64" height="64" fill="#d5f1ec" />
      <path d="M8 64c2-13 12-19 24-19s22 6 24 19z" fill="#0f766e" />
      <rect x="27" y="36" width="10" height="9" rx="3" fill="#8a5a36" />
      <ellipse cx="32" cy="29" rx="11.5" ry="13" fill="#8f5c37" />
      <path d="M18 24c0-10 6.5-15 14-15s14 5 14 15c0 2-1 3-2 3-2-5-6-8-12-8s-10 3-12 8c-1 0-2-1-2-3z" fill="#f2a900" />
      <path d="M22 16c4 3 16 3 20 0" stroke="#6e1630" strokeWidth="1.6" fill="none" />
      <g fill="none" stroke="#1b1b1f" strokeWidth="1.5">
        <circle cx="27" cy="29" r="3.6" />
        <circle cx="37" cy="29" r="3.6" />
        <path d="M30.6 29h2.8" />
      </g>
      <path d="M29 36c2 1 4 1 6 0" stroke="#3b1d0e" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </>
  );
}

function External() {
  return (
    <>
      <rect width="64" height="64" fill="#e9e2fb" />
      <path d="M8 64c2-13 12-19 24-19s22 6 24 19z" fill="#4c1d95" />
      <rect x="27" y="36" width="10" height="9" rx="3" fill="#a06a43" />
      <ellipse cx="32" cy="28" rx="12" ry="13.5" fill="#a77046" />
      <path d="M20 27c-1-11 5-16 12-16s14 5 12 16c-2-6-6-9-12-9s-10 3-12 9z" fill="#3b2a1f" />
      <circle cx="27" cy="28" r="1.4" fill="#1b1b1f" />
      <circle cx="37" cy="28" r="1.4" fill="#1b1b1f" />
      <path d="M28 35h8" stroke="#3b1d0e" strokeWidth="1.5" strokeLinecap="round" />
    </>
  );
}
