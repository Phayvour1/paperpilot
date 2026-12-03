/**
 * HTML templates for the fictional sample documents. Rendered to PDF/PNG by
 * scripts/generate-samples.ts. Every printed value uses the same formatters as the
 * demo extraction so "source text" highlights line up with the PDF text layer.
 */
import { formatDate, formatMoney, formatNumber } from "../src/lib/format";
import { sampleTotals, statementTotals, type SampleDocument } from "../src/lib/samples/catalog";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const FONT = {
  modern: `"Helvetica Neue", Helvetica, Arial, sans-serif`,
  bold: `"Avenir Next", "Helvetica Neue", Arial, sans-serif`,
  classic: `Georgia, "Times New Roman", serif`,
};

function page(body: string, css: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { width: 794px; min-height: 1123px; color: #1c1d21; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  table { border-collapse: collapse; width: 100%; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  ${css}
  </style></head><body>${body}</body></html>`;
}

function partyBlock(title: string, name: string, lines: string[], extra?: string[]) {
  return `<div class="party"><div class="label">${esc(title)}</div><div class="pname">${esc(name)}</div>${lines
    .map((l) => `<div>${esc(l)}</div>`)
    .join("")}${(extra ?? []).filter(Boolean).map((l) => `<div class="muted">${esc(l)}</div>`).join("")}</div>`;
}

/* ------------------------------------------------- Invoice & purchase order */

export function invoiceHtml(s: SampleDocument): string {
  const isPO = s.docType === "purchase_order";
  const t = sampleTotals(s);
  const accent = s.design.accent;
  const layout = s.design.layout;
  const title = isPO ? "Purchase Order" : "Invoice";

  // For a PO the issuer is the buyer; the supplier is the counter-party.
  const issuer = isPO ? s.billTo : s.vendor;
  const counter = isPO ? s.vendor : s.billTo;

  const rows = s.items
    .map(
      (i, idx) => `<tr class="${idx % 2 ? "alt" : ""}">
        <td class="idx">${idx + 1}</td>
        <td>${esc(i.description)}</td>
        <td class="num">${formatNumber(i.quantity)}</td>
        <td class="num">${formatMoney(i.unitPrice, s.currency)}</td>
        <td class="num">${formatMoney(i.quantity * i.unitPrice, s.currency)}</td>
      </tr>`,
    )
    .join("");

  const meta = [
    [isPO ? "PO number" : "Invoice No.", s.number],
    [isPO ? "Order date" : "Issue date", formatDate(s.issueDate)],
    [isPO ? "Deliver by" : "Due date", s.dueDate ? formatDate(s.dueDate) : "—"],
    ["Terms", s.paymentTerms ?? "—"],
    ["Currency", s.currency],
  ]
    .map(([k, v]) => `<div class="meta-row"><span class="mk">${k}</span><span class="mv">${esc(v)}</span></div>`)
    .join("");

  const stamp = s.stamp
    ? `<div class="stamp ${s.stamp === "RECEIVED" ? "stamp-received" : "stamp-reminder"}">${esc(s.stamp)}${
        s.stamp === "RECEIVED" ? `<small>${formatDate(addDays(s.issueDate, 3))}</small>` : ""
      }</div>`
    : "";

  const header =
    layout === "modern"
      ? `<header class="band"><div><div class="brand">${esc(issuer.name)}</div><div class="brand-sub">${issuer.lines.map(esc).join(" · ")}</div></div><div class="doc-title">${title}</div></header>`
      : layout === "bold"
        ? `<header class="boldhead"><div class="doc-title">${title}</div><div class="brand">${esc(issuer.name)}</div><div class="brand-sub">${issuer.lines.map(esc).join("<br>")}</div></header>`
        : `<header class="classic"><div class="brand">${esc(issuer.name)}</div><div class="brand-sub">${issuer.lines.map(esc).join(" · ")}</div><div class="rule"></div><div class="doc-title">${title}</div></header>`;

  const body = `
  <div class="sheet">
    ${header}
    ${stamp}
    <section class="top">
      ${partyBlock(isPO ? "Supplier" : "Bill to", counter.name, counter.lines, [counter.taxId ?? "", counter.email ?? ""])}
      <div class="meta">${meta}</div>
    </section>
    ${!isPO && issuer.taxId ? `<div class="taxid">${esc(issuer.taxId)}</div>` : ""}
    <table class="items">
      <thead><tr><th class="idx">#</th><th>Description</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num">Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <section class="totals">
      <div class="t-row"><span>Subtotal</span><span class="num">${formatMoney(t.subtotal, s.currency)}</span></div>
      <div class="t-row"><span>${esc(s.taxLabel)}</span><span class="num">${formatMoney(t.tax, s.currency)}</span></div>
      <div class="t-row grand"><span>${isPO ? "Order total" : "Total due"}</span><span class="num">${formatMoney(t.total, s.currency)}</span></div>
    </section>
    <footer>
      ${
        isPO
          ? `<div><b>Delivery:</b> ${esc(s.billTo.lines.join(", "))}. Please quote ${esc(s.number)} on all delivery notes and invoices.</div><div class="sign"><div class="line"></div>Authorised by — Procurement, ${esc(s.billTo.name)}</div>`
          : `<div><b>Payment details</b> — please reference <b>${esc(s.number)}</b>. ${
              s.currency === "NGN"
                ? "Bank transfer to Meridian Trust Bank · Acct 2049 1187 33"
                : s.currency === "GBP"
                  ? "Sort code 04-00-75 · Acct 31926819"
                  : "ACH routing 021000021 · Acct 4417 2290 18"
            }</div><div class="muted">${esc(issuer.email ?? "")} · Thank you for your business.</div>`
      }
      <div class="fiction">Fictional sample document generated for the PaperPilot demo.</div>
    </footer>
  </div>`;

  const font = FONT[layout];
  const css = `
  body { font-family: ${font}; font-size: 13px; }
  .sheet { padding: 0 0 40px; position: relative; min-height: 1123px; }
  .band { background: ${accent}; color: white; padding: 36px 56px; display: flex; justify-content: space-between; align-items: flex-end; }
  .band .brand { font-size: 24px; font-weight: 700; letter-spacing: -0.01em; }
  .band .brand-sub { opacity: .85; margin-top: 6px; font-size: 12px; }
  .band .doc-title { font-size: 34px; font-weight: 300; letter-spacing: .12em; text-transform: uppercase; }
  .boldhead { padding: 48px 56px 18px; border-left: 14px solid ${accent}; }
  .boldhead .doc-title { font-size: 52px; font-weight: 800; color: ${accent}; letter-spacing: -0.03em; line-height: 1; }
  .boldhead .brand { font-size: 20px; font-weight: 700; margin-top: 18px; }
  .boldhead .brand-sub { color: #555; margin-top: 4px; line-height: 1.5; }
  .classic { text-align: center; padding: 48px 56px 8px; }
  .classic .brand { font-size: 28px; font-weight: 700; color: ${accent}; letter-spacing: .02em; }
  .classic .brand-sub { color: #555; margin-top: 6px; font-style: italic; }
  .classic .rule { height: 3px; border-top: 1px solid ${accent}; border-bottom: 1px solid ${accent}; margin: 18px 0; }
  .classic .doc-title { font-size: 20px; letter-spacing: .4em; text-transform: uppercase; }
  .top { display: flex; justify-content: space-between; gap: 40px; padding: 30px 56px 10px; }
  .label { text-transform: uppercase; font-size: 10px; letter-spacing: .14em; color: #777; margin-bottom: 6px; }
  .pname { font-weight: 700; font-size: 15px; margin-bottom: 2px; }
  .party div { line-height: 1.55; }
  .muted { color: #777; }
  .meta { min-width: 270px; }
  .meta-row { display: flex; justify-content: space-between; gap: 24px; padding: 5px 0; border-bottom: 1px dashed #ddd; }
  .mk { color: #666; }
  .mv { font-weight: 600; }
  .taxid { padding: 0 56px; color: #666; font-size: 12px; }
  .items { margin: 26px 56px 0; width: calc(100% - 112px); }
  .items th { text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: .1em; color: ${layout === "modern" ? accent : "#444"}; border-bottom: 2px solid ${accent}; padding: 10px 8px; }
  .items td { padding: 11px 8px; border-bottom: 1px solid #eee; vertical-align: top; }
  .items tr.alt td { background: ${layout === "modern" ? "#f7f8f8" : "transparent"}; }
  .items .idx { width: 28px; color: #999; }
  .totals { margin: 18px 56px 0 auto; width: 330px; margin-right: 56px; }
  .t-row { display: flex; justify-content: space-between; padding: 7px 8px; }
  .t-row.grand { margin-top: 6px; border-top: 2px solid ${accent}; font-weight: 800; font-size: 17px; padding-top: 12px; }
  footer { margin: 56px 56px 0; padding-top: 18px; border-top: 1px solid #e5e5e5; font-size: 12px; line-height: 1.7; color: #444; }
  .sign { margin-top: 36px; width: 260px; color: #666; }
  .sign .line { border-top: 1px solid #333; margin-bottom: 6px; }
  .fiction { position: absolute; bottom: 22px; left: 56px; right: 56px; text-align: center; font-size: 9.5px; color: #aaa; letter-spacing: .04em; }
  .stamp { position: absolute; font-family: "Courier New", monospace; font-weight: 800; text-transform: uppercase; border: 4px solid; border-radius: 8px; padding: 6px 16px; opacity: .78; text-align: center; letter-spacing: .12em; }
  .stamp small { display: block; font-size: 12px; letter-spacing: .08em; }
  .stamp-received { color: #c0262d; border-color: #c0262d; transform: rotate(-11deg); top: 236px; right: 82px; font-size: 26px; background: rgba(255,255,255,.35); }
  .stamp-reminder { color: #b45309; border-color: #b45309; transform: rotate(8deg); top: 40px; right: 250px; font-size: 22px; background: rgba(255,251,235,.85); }
  `;
  return page(body, css);
}

function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/* --------------------------------------------------------- Bank statement */

export function statementHtml(s: SampleDocument): string {
  const st = s.statement!;
  const totals = statementTotals(st);
  let balance = st.openingBalance;
  const rows = st.transactions
    .map((tx) => {
      balance += tx.amount;
      return `<tr><td>${formatDate(tx.date)}</td><td>${esc(tx.description)}</td><td class="num">${tx.amount < 0 ? formatMoney(-tx.amount, s.currency) : ""}</td><td class="num">${
        tx.amount > 0 ? formatMoney(tx.amount, s.currency) : ""
      }</td><td class="num">${formatMoney(balance, s.currency)}</td></tr>`;
    })
    .join("");

  const body = `
  <div class="sheet">
    <header><div class="logo"><span class="mark"></span>${esc(s.vendor.name)}</div><div class="addr">${s.vendor.lines.map(esc).join("<br>")}</div></header>
    <h1>Business Current Account Statement</h1>
    <section class="info">
      <div>
        <div class="label">Account holder</div><div class="v">${esc(s.billTo.name)}</div>
        <div class="muted">${s.billTo.lines.map(esc).join(", ")}</div>
      </div>
      <div class="grid">
        <span>Account number</span><b>${esc(st.accountNumber)}</b>
        <span>Statement no.</span><b>${esc(s.number)}</b>
        <span>Period</span><b>${formatDate(st.periodStart)} – ${formatDate(st.periodEnd)}</b>
        <span>Currency</span><b>${s.currency}</b>
      </div>
    </section>
    <section class="summary">
      <div><span>Opening balance</span><b>${formatMoney(st.openingBalance, s.currency)}</b></div>
      <div><span>Total credits</span><b class="cr">${formatMoney(totals.credits, s.currency)}</b></div>
      <div><span>Total debits</span><b class="dr">${formatMoney(-totals.debits, s.currency)}</b></div>
      <div class="close"><span>Closing balance</span><b>${formatMoney(totals.closing, s.currency)}</b></div>
    </section>
    <table class="tx">
      <thead><tr><th>Date</th><th>Description</th><th class="num">Debit</th><th class="num">Credit</th><th class="num">Balance</th></tr></thead>
      <tbody><tr class="ob"><td>${formatDate(st.periodStart)}</td><td>Balance brought forward</td><td></td><td></td><td class="num">${formatMoney(st.openingBalance, s.currency)}</td></tr>${rows}</tbody>
    </table>
    <p class="note">Please examine this statement and report any discrepancy within 15 days. ${esc(s.vendor.name)} is a fictional bank created for the PaperPilot demo.</p>
    <div class="pg">Page 1 of 1</div>
  </div>`;
  const a = s.design.accent;
  const css = `
  body { font-family: "Helvetica Neue", Arial, sans-serif; font-size: 12px; }
  .sheet { padding: 44px 52px; position: relative; min-height: 1123px; }
  header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid ${a}; padding-bottom: 16px; }
  .logo { font-size: 22px; font-weight: 800; color: ${a}; display: flex; align-items: center; gap: 10px; letter-spacing: -0.01em; }
  .mark { width: 26px; height: 26px; border-radius: 6px; background: linear-gradient(135deg, ${a}, #65a30d); display: inline-block; }
  .addr { text-align: right; color: #555; line-height: 1.5; }
  h1 { font-size: 17px; margin: 22px 0 14px; font-weight: 600; }
  .info { display: flex; justify-content: space-between; gap: 30px; }
  .label { font-size: 10px; text-transform: uppercase; letter-spacing: .12em; color: #777; }
  .v { font-size: 15px; font-weight: 700; margin: 3px 0; }
  .muted { color: #666; }
  .grid { display: grid; grid-template-columns: auto auto; gap: 5px 22px; }
  .grid span { color: #666; }
  .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 22px 0; }
  .summary div { background: #f3f6f2; border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
  .summary span { color: #666; font-size: 10.5px; text-transform: uppercase; letter-spacing: .08em; }
  .summary b { font-size: 14px; }
  .summary .close { background: ${a}; color: white; }
  .summary .close span { color: #d9f99d; }
  .cr { color: #15803d; } .dr { color: #b91c1c; }
  .tx th { text-align: left; background: #eef2ec; padding: 8px; font-size: 10.5px; text-transform: uppercase; letter-spacing: .08em; color: #333; }
  .tx td { padding: 8px; border-bottom: 1px solid #eee; }
  .tx tr.ob td { color: #666; font-style: italic; }
  .note { color: #777; font-size: 10.5px; margin-top: 26px; line-height: 1.6; }
  .pg { position: absolute; bottom: 26px; right: 52px; color: #999; font-size: 10px; }
  `;
  return page(body, css);
}

/* ---------------------------------------------------------------- Receipt */

export function receiptHtml(s: SampleDocument): string {
  const t = sampleTotals(s);
  const rows = s.items
    .map(
      (i) => `<div class="item"><div class="d">${esc(i.description)}</div><div class="q">${i.quantity} x ${formatNumber(i.unitPrice)}</div><div class="a">${formatMoney(
        i.quantity * i.unitPrice,
        s.currency,
      )}</div></div>`,
    )
    .join("");
  const seed = s.number.charCodeAt(s.number.length - 1);
  const angle = s.featured ? -3.2 : seed % 2 ? 2.1 : -1.6;

  const body = `
  <div class="table">
    <div class="receipt" style="transform: rotate(${angle}deg)">
      <div class="m">${esc(s.vendor.name.toUpperCase())}</div>
      <div class="c">${s.vendor.lines.map(esc).join("<br>")}</div>
      <div class="c">Tel 0809 555 0142</div>
      <div class="hr"></div>
      <div class="row"><span>Receipt No:</span><span>${esc(s.number)}</span></div>
      <div class="row"><span>Date:</span><span>${formatDate(s.issueDate)} 13:42</span></div>
      <div class="row"><span>Table 7 · Server: Ada</span><span></span></div>
      <div class="hr"></div>
      ${rows}
      <div class="hr"></div>
      <div class="row"><span>Subtotal</span><span>${formatMoney(t.subtotal, s.currency)}</span></div>
      <div class="row fold"><span>${esc(s.taxLabel)}</span><span>${formatMoney(t.tax, s.currency)}</span></div>
      <div class="row total"><span>TOTAL</span><span>${formatMoney(t.total, s.currency)}</span></div>
      <div class="hr"></div>
      <div class="row"><span>Paid:</span><span>${esc(s.paymentTerms ?? "Cash")}</span></div>
      <div class="c thanks">*** THANK YOU · COME AGAIN ***</div>
      <div class="barcode"></div>
      <div class="c tiny">Fictional receipt · PaperPilot demo</div>
    </div>
  </div>`;
  const css = `
  body { width: 900px; min-height: 0; }
  .table { width: 900px; height: 1200px; display: flex; align-items: center; justify-content: center;
    background:
      radial-gradient(ellipse at 30% 20%, rgba(255,240,215,.35), transparent 55%),
      repeating-linear-gradient(92deg, rgba(0,0,0,.05) 0 2px, transparent 2px 9px),
      linear-gradient(160deg, #6b4a2f, #3e2a1a 70%, #2b1d12); }
  .receipt { width: 400px; padding: 34px 30px 30px; font-family: "Courier New", Menlo, monospace; font-size: 15px; color: #2a2a2a;
    background:
      linear-gradient(180deg, rgba(0,0,0,0) 74%, rgba(0,0,0,.10) 75.5%, rgba(255,255,255,.4) 76.5%, rgba(0,0,0,0) 78%),
      linear-gradient(115deg, rgba(0,0,0,.035), rgba(0,0,0,0) 40%, rgba(0,0,0,.05)),
      #f7f3ea;
    box-shadow: 0 30px 60px rgba(0,0,0,.55), 0 6px 14px rgba(0,0,0,.35);
    filter: contrast(.96) blur(.25px);
    clip-path: polygon(0 0, 4% 1%, 9% 0, 15% 1%, 22% 0, 30% 1%, 38% 0, 47% 1%, 55% 0, 63% 1%, 71% 0, 80% 1%, 88% 0, 95% 1%, 100% 0, 100% 100%, 94% 99%, 87% 100%, 79% 99%, 70% 100%, 61% 99%, 52% 100%, 44% 99%, 35% 100%, 27% 99%, 18% 100%, 10% 99%, 3% 100%, 0 99%); }
  .m { text-align: center; font-size: 22px; font-weight: 800; letter-spacing: .06em; margin-bottom: 6px; }
  .c { text-align: center; line-height: 1.45; }
  .hr { border-top: 2px dashed #8a8579; margin: 12px 0; }
  .row { display: flex; justify-content: space-between; line-height: 1.7; }
  .item { margin-bottom: 6px; }
  .item .d { font-weight: 700; }
  .item .q { color: #555; float: left; }
  .item .a { text-align: right; }
  .fold { opacity: .55; filter: blur(.7px); }
  .total { font-size: 19px; font-weight: 800; margin-top: 4px; }
  .thanks { margin-top: 14px; font-weight: 700; }
  .barcode { height: 46px; margin: 14px 30px 8px; background: repeating-linear-gradient(90deg, #222 0 2px, transparent 2px 4px, #222 4px 7px, transparent 7px 9px, #222 9px 10px, transparent 10px 13px); }
  .tiny { font-size: 10px; color: #8a8579; }
  `;
  return page(body, css);
}

export function renderSample(s: SampleDocument) {
  if (s.docType === "receipt") return receiptHtml(s);
  if (s.docType === "bank_statement") return statementHtml(s);
  return invoiceHtml(s);
}
