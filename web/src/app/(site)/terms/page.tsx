import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/components/site/info";
import { LegalShell, type LegalSection } from "../_legal";

export const metadata: Metadata = { title: "Terms of Service" };

const sections: LegalSection[] = [
  {
    id: "service",
    title: "The service",
    body: (
      <p>
        Staffly is an AI sales assistant. It replies to your business&apos;s leads on WhatsApp and other channels,
        answers from the details you provide, and books visits. Staffly is in early access, and features may change.
      </p>
    ),
  },
  {
    id: "responsibilities",
    title: "Your responsibilities",
    body: (
      <ul>
        <li>Keep your business details, prices and documents in Staffly accurate and up to date.</li>
        <li>
          Use Staffly only to reply to people who contacted your business, and follow WhatsApp&apos;s Business and
          Commerce Policies and the law, including on marketing messages and consent.
        </li>
        <li>Don&apos;t use Staffly for spam, fraud, or anything illegal or harmful.</li>
        <li>Keep your team&apos;s logins safe, and tell us if you think your account has been misused.</li>
      </ul>
    ),
  },
  {
    id: "ai-replies",
    title: "AI replies",
    body: (
      <p>
        Replies are written by an AI model from your business&apos;s details. They can sometimes be wrong. Staffly
        sends questions about discounts, payments and other commitments to your team, and your team can answer or take
        over any chat. You&apos;re responsible for offers and commitments your business makes.
      </p>
    ),
  },
  {
    id: "data",
    title: "Your data",
    body: (
      <p>
        Your business&apos;s data stays yours. We use it only to run Staffly for you, as described in the{" "}
        <Link href="/privacy">Privacy Policy</Link>. You can ask us to delete it at any time; see{" "}
        <Link href="/data-deletion">Data deletion</Link>.
      </p>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party services",
    body: (
      <p>
        Staffly uses Meta&apos;s WhatsApp Business Platform and other providers. Their terms also apply to your use of
        them, and we&apos;re not responsible for their outages or decisions, such as limits on your WhatsApp account.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Availability and liability",
    body: (
      <p>
        We work to keep Staffly running, but we don&apos;t promise it will always be available or free of errors. To
        the extent the law allows, we&apos;re not liable for indirect losses, such as lost leads or sales.
      </p>
    ),
  },
  {
    id: "ending",
    title: "Ending the service",
    body: <p>You can stop using Staffly at any time. We may suspend an account that breaks these terms.</p>,
  },
  {
    id: "changes",
    title: "Changes",
    body: <p>If we change these terms, we update the date at the top of this page.</p>,
  },
  {
    id: "law",
    title: "Law",
    body: <p>These terms are governed by the laws of India.</p>,
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        <a href={`mailto:${site.email}`}>{site.email}</a>
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      path="/terms"
      intro={
        <>
          These terms apply to businesses that use Staffly. Staffly is operated by {site.operator}, {site.location}{" "}
          (&quot;we&quot;, &quot;us&quot;). By using Staffly, your business agrees to these terms.
        </>
      }
      sections={sections}
    />
  );
}
