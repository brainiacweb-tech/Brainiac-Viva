export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-14 sm:px-6 [&_h1]:text-[2rem] [&_h1]:font-semibold [&_h2]:mt-10 [&_h2]:text-title [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-4 [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-muted-foreground">
      {children}
    </article>
  );
}
