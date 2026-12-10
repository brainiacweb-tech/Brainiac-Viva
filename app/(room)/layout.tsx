/** Full-screen layout for the Defense Room: no app chrome, maximum focus. Pages check auth themselves. */
export default function RoomLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="main" className="hall-bg min-h-dvh">
      {children}
    </main>
  );
}
