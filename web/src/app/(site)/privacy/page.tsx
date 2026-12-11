import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/components/site/info";
import { LegalShell, type LegalSection } from "../_legal";

export const metadata: Metadata = { title: "Privacy Policy" };

const sections: LegalSection[] = [
  {
    id: "messaging",
    title: "If you message a business that uses Staffly",
    body: (
      <>
        <p>We receive and store:</p>
        <ul>
          <li>your WhatsApp name and phone number;</li>
          <li>the messages you send and the replies you receive;</li>
          <li>
            details you share in the chat, such as the city, budget or type of property you&apos;re looking for, and
            any visit you book.
          </li>
        </ul>
        <p>We don&apos;t collect payment details, passwords or your contacts.</p>
      </>
    ),
  },
  {
    id: "businesses",
    title: "If your business uses Staffly",
    body: (
      <p>
        We store the account details of you and your team (name and email), the business details and documents you
        add, your WhatsApp Business connection, and, if you connect it, the Google Calendar events Staffly creates
        for booked visits.
      </p>
    ),
  },
  {
    id: "website",
    title: "This website",
    body: (
      <p>
        This website doesn&apos;t use cookies, analytics or advertising trackers. If you email us, we keep the email
        to reply to you.
      </p>
    ),
  },
  {
    id: "use",
    title: "How we use information",
    body: (
      <>
        <ul>
          <li>To reply to messages, answer questions and book visits that customers ask for.</li>
          <li>So the business&apos;s team can see the conversation and help when needed.</li>
          <li>To run, secure and improve the service for that business.</li>
        </ul>
        <p>
          Replies are written by an AI model. Before messages are sent to the AI model, phone numbers and email
          addresses in them are masked. The AI model provider processes the text only to write the reply.
        </p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Who can see it",
    body: (
      <p>
        Only the business that was messaged and the people on its team, and our operators when needed to run and fix
        the service. We don&apos;t sell information or use it for advertising. We share it only with the service
        providers needed to run Staffly (hosting, WhatsApp by Meta, the AI model provider and, if a business connects
        it, Google Calendar), or when the law requires it.
      </p>
    ),
  },
  {
    id: "retention",
    title: "How long we keep it",
    body: (
      <p>
        As long as the business needs it to serve its customers, or until deletion is requested. When a business stops
        using Staffly, its data is deleted within 30 days of its request.
      </p>
    ),
  },
  {
    id: "choices",
    title: "Your choices",
    body: (
      <p>
        You can ask us what information we hold about you, ask us to correct it, or ask us to delete it. See{" "}
        <Link href="/data-deletion">Data deletion</Link> for how.
      </p>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <p>
        Information is sent over encrypted connections, and access is limited to the business&apos;s own team and our
        operators.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes",
    body: <p>If we change this policy, we update the date at the top of this page.</p>,
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about this policy: <a href={`mailto:${site.email}`}>{site.email}</a>
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      path="/privacy"
      intro={
        <>
          Staffly is an AI sales assistant that businesses use to reply to people who contact them on WhatsApp and
          other channels. Staffly is operated by {site.operator}, {site.location} (&quot;we&quot;, &quot;us&quot;).
          This policy explains what information Staffly handles and what you can do about it.
        </>
      }
      sections={sections}
    />
  );
}
