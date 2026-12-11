"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/brand/theme-toggle";
import { Button } from "@/components/ui/button";

/** Phones and tablets: the marketing nav, theme and sign-in in a sheet that slides in from the right. */
export function SiteMobileMenu({ nav }: { nav: [href: string, label: string][] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  const close = () => setOpen(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open menu"
          className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground lg:hidden"
        >
          <Menu className="size-5" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 lg:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          className="safe-bottom fixed inset-y-0 right-0 z-50 flex w-[82vw] max-w-[320px] flex-col overflow-y-auto border-l bg-card px-4 pb-4 pt-4 shadow-2xl outline-none data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:animate-in data-[state=open]:slide-in-from-right lg:hidden"
        >
          <div className="flex items-center justify-between">
            <Logo className="px-2" />
            <Dialog.Close className="grid size-11 place-items-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Close menu">
              <X className="size-5" />
            </Dialog.Close>
          </div>
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <nav aria-label="Main" className="mt-6 flex flex-col gap-1">
            {nav.map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={close}
                className="flex h-11 items-center rounded-lg px-3 text-small font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-between rounded-lg border px-3 py-1">
            <span className="text-small text-muted-foreground">Theme</span>
            <ThemeToggle />
          </div>
          <div className="mt-auto flex flex-col gap-2 pt-6">
            <Button asChild variant="outline" className="h-11">
              <Link href="/login" onClick={close}>
                Sign in
              </Link>
            </Button>
            <Button asChild className="h-11">
              <Link href="/login" onClick={close}>
                Get started
              </Link>
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
