export const FAQS = [
  {
    q: "What kinds of documents can it read?",
    a: "Invoices, receipts, bank statements and purchase orders, as PDFs, scans or phone photos (PNG, JPG or WebP). Files can be up to 10 MB and PDFs up to 10 pages.",
  },
  {
    q: "Does anything get paid or posted without us?",
    a: "No. PaperPilot never moves money. Rows only leave the workspace after a document is approved, either by a person or by a rule you wrote, such as approving clean receipts under a set amount.",
  },
  {
    q: "What happens when it isn't sure?",
    a: "Every field gets a confidence score. Anything under 80% is highlighted, and the document waits in Needs review until someone confirms or corrects it.",
  },
  {
    q: "Which currencies does it handle?",
    a: "Naira, US dollars, pounds and euros. Amounts stay in the currency on the document, and the Spend view converts them to one reporting currency for totals.",
  },
  {
    q: "Can I try it without uploading our own files?",
    a: "Yes. Open the sample company to get a private copy of a logistics firm's books, with a few problems left in. Nothing you do there affects anyone else.",
  },
  {
    q: "Where does our data go?",
    a: "Each workspace is stored separately and every request is checked against your session. See the security page for what is stored and for how long.",
  },
];

export function Faq() {
  return (
    <dl className="divide-y divide-border border-y border-border">
      {FAQS.map((item) => (
        <div key={item.q} className="grid gap-2 py-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)] md:gap-10">
          <dt className="text-[15px] font-semibold">{item.q}</dt>
          <dd className="text-[14.5px] leading-relaxed text-muted">{item.a}</dd>
        </div>
      ))}
    </dl>
  );
}
