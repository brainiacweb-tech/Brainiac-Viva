import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * An open page section: a heading and its content, separated from the section above by a hairline and space instead
 * of a boxed card. Use Card only where the box means something (a choice tile, a score, a panelist).
 */
export function Section({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return <section className={cn("min-w-0 border-t pt-6", className)} {...props} />;
}
export function SectionHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-4 flex flex-col gap-1", className)} {...props} />;
}
export function SectionTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("text-title font-semibold", className)} {...props} />;
}
export function SectionDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-small text-muted-foreground", className)} {...props} />;
}
export function SectionContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("min-w-0", className)} {...props} />;
}
