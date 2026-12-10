import type { Metadata } from "next";
import { Prose } from "@/components/landing/prose";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <Prose>
      <h1>Terms of use</h1>
      <p>Last updated: 10 December 2026.</p>
      <h2>A practice tool</h2>
      <p>
        Brainiac Viva helps you prepare for a project defense. It does not guarantee any grade or outcome. Real panels
        differ, and your lecturers and institution make every final decision.
      </p>
      <h2>Academic integrity</h2>
      <p>
        The app helps you understand and explain your own work. It does not write chapters or produce work for you to
        submit. Use it in line with your institution&apos;s rules.
      </p>
      <h2>Your content</h2>
      <p>
        You own what you upload. You give us permission to process it only to provide the service to you and your group.
        Only upload documents you have the right to use.
      </p>
      <h2>AI can be wrong</h2>
      <p>
        AI feedback can be mistaken or incomplete. Check important points with your supervisor. For lecturers, AI-drafted
        grades are suggestions only and must be reviewed before use.
      </p>
      <h2>Fair use</h2>
      <p>We apply daily limits to AI features to keep the service available and affordable for everyone.</p>
    </Prose>
  );
}
