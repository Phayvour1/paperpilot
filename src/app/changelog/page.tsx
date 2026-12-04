import type { Metadata } from "next";
import { PageIntro } from "@/components/site/page-intro";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export const metadata: Metadata = { title: "Changelog" };

const ENTRIES: Array<{ date: string; title: string; items: string[] }> = [
  {
    date: "4 Dec 2026",
    title: "Accounts and private workspaces",
    items: [
      "Sign up with your work email. Every company gets its own workspace, and every request is checked against your session.",
      "The sample company now opens as a private copy for each visitor, so you can approve, reject and export without touching anyone else's data.",
      "Keyboard review: A approves, J and K move through what's left to check. Approving opens the next document.",
    ],
  },
  {
    date: "18 Nov 2026",
    title: "Duplicate detection across reminders",
    items: [
      "Re-sent invoices and payment reminders are matched to the original by vendor and number, or by vendor, date and amount, and held before approval.",
    ],
  },
  {
    date: "29 Oct 2026",
    title: "Signed webhooks",
    items: [
      "Webhook deliveries carry an x-paperpilot-signature header (HMAC-SHA256 of the raw body).",
      "Private, loopback and link-local addresses are refused, and redirects are not followed.",
      "A Send test button posts your latest approved document to the endpoint and logs the response.",
    ],
  },
  {
    date: "7 Oct 2026",
    title: "Spend view",
    items: ["Monthly spend by category, top vendors and category share, converted to one reporting currency.", "Switch between all extracted documents and approved only."],
  },
  {
    date: "15 Sep 2026",
    title: "Bank statements",
    items: ["Statements are read transaction by transaction and rolled forward from the opening balance to check the closing balance."],
  },
];

export default function ChangelogPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <PageIntro eyebrow="Changelog" title="What's new in PaperPilot" />
        <section className="mx-auto max-w-[1200px] px-5 py-14 sm:px-8">
          <ol className="divide-y divide-border border-y border-border">
            {ENTRIES.map((entry) => (
              <li key={entry.date} className="grid gap-3 py-8 md:grid-cols-[200px_minmax(0,1fr)] md:gap-10">
                <time className="num text-[13px] text-muted">{entry.date}</time>
                <div>
                  <h2 className="text-[19px] font-semibold tracking-[-0.02em]">{entry.title}</h2>
                  <ul className="mt-3 max-w-[680px] list-disc space-y-2 pl-5 text-[14.5px] leading-relaxed text-muted marker:text-subtle">
                    {entry.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
