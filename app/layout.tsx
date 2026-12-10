import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ServiceWorker } from "@/components/providers/service-worker";
import { PwaBanners } from "@/components/pwa/pwa-banners";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const sora = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap", weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: { default: "Brainiac Viva — Rehearse your defense before the panel does", template: "%s · Brainiac Viva" },
  description:
    "Prepare for your final-year project defense against a panel of AI lecturers. Coaching, mock vivas with voice, and an honest verdict. A BrainiacTech Hub product.",
  applicationName: "Brainiac Viva",
  appleWebApp: { capable: true, title: "Viva", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
  openGraph: {
    title: "Brainiac Viva",
    description: "Rehearse your defense before the panel does.",
    siteName: "Brainiac Viva",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#121214",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`dark ${inter.variable} ${sora.variable}`} style={{ colorScheme: "dark" }}>
      {/* Browser extensions (Grammarly, ColorZilla, password managers) inject attributes into <body>
          before React hydrates. This only ignores attribute differences on <body> itself, not its children. */}
      <body className="min-h-dvh" suppressHydrationWarning>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-card focus:px-4 focus:py-2 focus:shadow">
          Skip to content
        </a>
        <ThemeProvider>
          {children}
          <ServiceWorker />
          <PwaBanners />
        </ThemeProvider>
      </body>
    </html>
  );
}
