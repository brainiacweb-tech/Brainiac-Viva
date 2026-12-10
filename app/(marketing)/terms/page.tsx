import type { Metadata } from "next";
import { FileText, Gauge, GraduationCap, ScrollText, Sparkles, TriangleAlert } from "lucide-react";
import { LegalPage, LegalSection } from "@/components/landing/legal";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <LegalPage
      icon={ScrollText}
      title="Terms of use"
      updated="10 December 2026"
      intro="The short version: it's a practice tool, your work stays yours, and you make the final call."
    >
      <LegalSection icon={GraduationCap} title="A practice tool">
        <p>
          Brainiac Viva helps you prepare for a project defense. It does not guarantee any grade or outcome. Real panels
          differ, and your lecturers and institution make every final decision.
        </p>
      </LegalSection>

      <LegalSection icon={Sparkles} title="Academic integrity">
        <p>
          The app helps you understand and explain your own work. It does not write chapters or produce work for you to
          submit. Use it in line with your institution&apos;s rules.
        </p>
      </LegalSection>

      <LegalSection icon={FileText} title="Your content">
        <p>
          You own what you upload. You give us permission to process it only to provide the service to you and your
          group. Only upload documents you have the right to use.
        </p>
      </LegalSection>

      <LegalSection icon={TriangleAlert} title="AI can be wrong">
        <p>
          AI feedback can be mistaken or incomplete. Check important points with your supervisor. For lecturers,
          AI-drafted grades are suggestions only and must be reviewed before use.
        </p>
      </LegalSection>

      <LegalSection icon={Gauge} title="Fair use">
        <p>We apply daily limits to AI features to keep the service available and affordable for everyone.</p>
      </LegalSection>
    </LegalPage>
  );
}
