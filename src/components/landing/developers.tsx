import { CodeBlock } from "@/components/site/code-block";
import { LinkButton } from "@/components/ui/button";

const PAYLOAD = `{
  "event": "document.approved",
  "document": {
    "id": "doc_hist-cwl-2026-0395",
    "document_type": "Invoice",
    "vendor": "Cloudworks Lagos Ltd",
    "document_number": "CWL-2026-0395",
    "issue_date": "2026-10-12",
    "currency": "NGN",
    "subtotal": 1670000,
    "tax": 125250,
    "total": 1795250,
    "category": "Cloud & Software",
    "confidence": 0.95,
    "flags": "",
    "line_items": [ … ]
  }
}`;

const VERIFY = `import { createHmac, timingSafeEqual } from "node:crypto";

export function isFromPaperPilot(rawBody: string, header: string, secret: string) {
  const expected = "sha256=" + createHmac("sha256", secret).update(rawBody).digest("hex");
  return header.length === expected.length &&
    timingSafeEqual(Buffer.from(header), Buffer.from(expected));
}`;

export function Developers() {
  return (
    <section className="py-24 sm:py-28">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 sm:px-8 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className="text-[13px] font-medium text-primary">For developers</p>
          <h2 className="mt-3 text-[32px] leading-[1.08] font-semibold tracking-[-0.035em] text-balance sm:text-[38px]">Clean JSON, signed, the moment it&apos;s approved.</h2>
          <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
            Every approval can POST the document and its line items to your endpoint. Payloads are signed with your secret in the{" "}
            <code className="rounded-sm bg-surface-2 px-1 font-mono text-[13px]">x-paperpilot-signature</code> header, and private network addresses are refused.
          </p>
          <LinkButton href="/docs#webhooks" variant="outline" className="mt-6">
            Read the webhook docs
          </LinkButton>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <CodeBlock title="POST https://your-app.com/hooks/paperpilot">{PAYLOAD}</CodeBlock>
          <CodeBlock title="verify.ts">{VERIFY}</CodeBlock>
        </div>
      </div>
    </section>
  );
}
