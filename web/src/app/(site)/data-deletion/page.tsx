import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/components/site/info";
import { LegalShell, type LegalSection } from "../_legal";

export const metadata: Metadata = { title: "Data deletion" };

const sections: LegalSection[] = [
  {
    id: "customers",
    title: "If you messaged a business that uses Staffly",
    body: (
      <>
        <ol>
          <li>
            Send an email to <a href={`mailto:${site.email}?subject=Delete%20my%20data`}>{site.email}</a> with the
            subject &quot;Delete my data&quot;.
          </li>
          <li>Include the phone number you messaged from, and the name of the business if you know it.</li>
        </ol>
        <p>You can also simply ask in the WhatsApp chat, and the business&apos;s team will pass it on.</p>
      </>
    ),
  },
  {
    id: "businesses",
    title: "If your business uses Staffly",
    body: (
      <p>
        Email us from the address on your Staffly account and ask for your business account to be deleted. This
        deletes your team&apos;s accounts, business details and documents, leads and conversations.
      </p>
    ),
  },
  {
    id: "next",
    title: "What happens next",
    body: (
      <>
        <p>
          We delete the messages and details within 30 days and confirm by email. We may keep a record that the request
          was made, and anything the law requires us to keep.
        </p>
        <p>
          See the <Link href="/privacy">Privacy Policy</Link> for what we collect and why.
        </p>
      </>
    ),
  },
];

export default function DataDeletionPage() {
  return (
    <LegalShell
      title="Data deletion"
      path="/data-deletion"
      intro="You can ask us to delete the information Staffly holds about you at any time."
      sections={sections}
    />
  );
}
