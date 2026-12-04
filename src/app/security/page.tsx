import type { Metadata } from "next";
import { PageIntro } from "@/components/site/page-intro";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = { title: "Security" };

const GROUPS: Array<{ title: string; items: Array<[string, string]> }> = [
  {
    title: "Accounts and access",
    items: [
      ["Passwords", "Stored only as salted scrypt hashes. We can't read them, and sign-in errors don't reveal whether an email has an account."],
      ["Sessions", "A signed, HTTP-only cookie that expires after seven days. It can't be read by page scripts or altered without breaking its signature."],
      ["Workspace isolation", "Every document, rule and file is stored under your workspace, and every request is checked against your session before anything is read or written."],
      ["Sign-in protection", "Repeated sign-in and sign-up attempts from one network address are rate limited."],
    ],
  },
  {
    title: "Documents",
    items: [
      ["File checks", "File types are identified from their contents, not their names. Size and page limits are enforced before anything is processed."],
      ["Originals", "Uploaded files are kept with your workspace so reviewers can see them next to the extracted values, and are deleted when you delete the document."],
      ["Reading", "Documents are sent to the model provider over TLS for reading only. They are not used to train models."],
      ["No payments", "PaperPilot never moves money. It prepares and approves data; paying a bill stays in your bank or accounting tool."],
    ],
  },
  {
    title: "Outbound data",
    items: [
      ["Signed webhooks", "Deliveries can be signed with your secret (HMAC-SHA256) so your endpoint can reject anything that didn't come from your workspace."],
      ["Network guard", "Webhook and Slack URLs that resolve to private, loopback or link-local addresses are refused, and redirects are not followed."],
      ["Audit trail", "Every rule match, delivery, export, approval and rejection is written to the workspace activity log with its outcome."],
    ],
  },
];

export default function SecurityPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageIntro eyebrow="Security" title="Your books are the last thing that should leak.">
          What we store, how it is separated from other customers, and what leaves your workspace.
        </PageIntro>
        <section className="mx-auto max-w-[1200px] space-y-14 px-5 py-14 sm:px-8">
          {GROUPS.map((group) => (
            <div key={group.title} className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)] md:gap-10">
              <h2 className="text-[19px] font-semibold tracking-[-0.02em]">{group.title}</h2>
              <dl className="divide-y divide-border border-y border-border">
                {group.items.map(([term, detail]) => (
                  <div key={term} className="grid gap-1 py-4 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-6">
                    <dt className="text-[14.5px] font-medium">{term}</dt>
                    <dd className="text-[14.5px] leading-relaxed text-muted">{detail}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
