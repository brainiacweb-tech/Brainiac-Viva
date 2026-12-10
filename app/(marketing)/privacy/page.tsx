import type { Metadata } from "next";
import { Prose } from "@/components/landing/prose";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <Prose>
      <h1>Privacy, in plain English</h1>
      <p>Last updated: 10 December 2026.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Your name, email and profile photo from Google when you sign in.</li>
        <li>The role, institution and department you choose at onboarding.</li>
        <li>The documents you upload, and what you type or say during coaching and mock defenses.</li>
        <li>Basic usage counts (how many AI requests you made) so we can keep the service affordable.</li>
      </ul>
      <h2>Who can see your documents</h2>
      <p>
        Only you and the group members you invite. Lecturers cannot open your documents. If you join a lecturer&apos;s
        Defense Room, they see your scores only if you switch on sharing, and your transcripts only if you switch that on
        separately. Both are off by default for transcripts.
      </p>
      <h2>How AI is used</h2>
      <p>
        Your project text is sent to Anthropic&apos;s Claude API to generate coaching, panel questions and verdicts.
        It is not used to train models. We never put your project content in share cards, logs or analytics.
      </p>
      <h2>Deleting your data</h2>
      <p>
        You can delete any document, any project, or your whole account from Settings. Deleting your account removes
        your profile, projects you own, documents, sessions and scores.
      </p>
      <h2>Contact</h2>
      <p>Brainiac Viva is a BrainiacTech Hub product. Reach us via brainiactechhub.dev.</p>
    </Prose>
  );
}
