import type { LucideIcon } from "lucide-react";

export function PageHeader({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description?: string;
  /** Optional Lucide icon shown in a saffron badge before the title. */
  icon?: LucideIcon;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex items-start gap-3.5">
        {Icon && (
          <span className="mt-0.5 grid size-11 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent ring-1 ring-accent/25">
            <Icon className="size-[22px]" strokeWidth={2.25} aria-hidden />
          </span>
        )}
        <div>
          <h1 className="text-[1.75rem] font-semibold leading-tight sm:text-[2rem]">{title}</h1>
          {description && <p className="mt-1.5 text-muted-foreground">{description}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}
