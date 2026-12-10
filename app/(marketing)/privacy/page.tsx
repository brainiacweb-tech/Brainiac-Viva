import type { Metadata } from "next";
import { Bot, Database, Mail, ShieldCheck, Trash2, Users } from "lucide-react";
import { LegalList, LegalPage, LegalSection } from "@/components/landing/legal";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <LegalPage
      icon={ShieldCheck}
      title="Privacy, in plain English"
      updated="10 December 2026"
      intro="What we collect, who can see it, and how to delete it. No small print."
    >
      <LegalSection icon={Database} title="What we collect">
        <LegalList
          items={[
            "Your name, email and profile photo from Google when you sign in.",
            "The role, institution and department you choose at onboarding.",
            "The documents you upload, and what you type or say during coaching and mock defenses.",
            "Basic usage counts (how many AI requests you made) so we can keep the service affordable.",
          ]}
        />
      </LegalSection>

      <LegalSection icon={Users} title="Who can see your documents">
        <p>
          Only you and the group members you invite. Lecturers cannot open your documents. If you join a lecturer&apos;s
          Defense Room, they see your scores only if you switch on sharing, and your transcripts only if you switch that
          on separately. Both are off by default.
        </p>
      </LegalSection>

      <LegalSection icon={Bot} title="How AI is used">
        <p>
          Your project text is sent to Anthropic&apos;s Claude API to generate coaching, panel questions and verdicts. It
          is not used to train models. We never put your project content in share cards, logs or analytics.
        </p>
      </LegalSection>

      <LegalSection icon={Trash2} title="Deleting your data">
        <p>
          You can delete any document, any project, or your whole account from Settings. Deleting your account removes
          your profile, projects you own, documents, sessions and scores.
        </p>
      </LegalSection>

      <LegalSection icon={Mail} title="Contact">
        <p>
          Brainiac Viva is a BrainiacTech Hub product. Reach us via{" "}
          <a href="https://brainiactechhub.dev" rel="noopener" className="font-medium text-primary underline-offset-4 hover:underline">
            brainiactechhub.dev
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
