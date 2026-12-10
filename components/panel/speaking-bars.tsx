import { cn } from "@/lib/utils";

/** Little sound-wave indicator shown while a panelist "speaks". Static under reduced motion (via global CSS). */
export function SpeakingBars({ active, className }: { active: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex h-3.5 items-end gap-[2px]", className)} aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn("w-[3px] origin-bottom rounded-full bg-accent transition-opacity", active ? "animate-speak opacity-100" : "opacity-30")}
          style={{ height: "100%", animationDelay: `${i * 0.13}s`, transform: active ? undefined : "scaleY(0.35)" }}
        />
      ))}
    </span>
  );
}
