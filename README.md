# PaperPilot: invoices, receipts and statements, checked before they reach your books

![PaperPilot](screenshots/cover.png)

PaperPilot turns invoices, receipts, bank statements and purchase orders into clean, reviewable data. Claude reads each file (PDF or photo), classifies it, extracts a typed schema with a confidence score and the verbatim source text for every field, and the app checks the result before anyone approves it: totals that don't add up, likely duplicates and low-confidence values are flagged. Approved documents flow to CSV/Excel, Google Sheets, Slack approvals or any webhook (Zapier, n8n, Make) through plain-language rules.

Live: https://paperpilot-ten-flax.vercel.app. Create an account, or open the sample company for a private copy of a logistics firm's books. Every company, person and document in the sample workspace is fictional. Without an Anthropic API key the app replays stored results for the bundled sample documents.

## Features

- **Accounts and private workspaces**: email and password sign-up (scrypt hashes, signed HTTP-only session cookie, rate-limited), a proxy that guards `/app`, and every API route scoped to the session's workspace. Each visitor to the sample company gets their own seeded copy.
- **Multi-file upload**: drag and drop PDFs, PNG/JPG/WebP photos and scans; magic-byte type checks, size, page and per-upload limits.
- **Live processing queue**: each document moves through *classifying → extracting → validating* with progress, retries and honest failure messages.
- **Classify, then extract**: a cheap classification call picks the document type; a per-type zod schema (invoice, receipt, bank statement, purchase order) drives structured output. Invalid output is retried once with the validation error fed back.
- **Review split view**: the original rendered with pdf.js on the left (hover a field to highlight where it was read); editable fields, confidence badges, low-confidence values highlighted with their source snippet, editable line items, a totals check and duplicate detection on the right. Approve, reject with a reason, or reopen.
- **Checks**: line items vs. subtotal, subtotal + tax vs. total, bank statement roll-forward (opening + transactions = closing), duplicate detection by vendor + document number or vendor + date + amount.
- **Exports**: real CSV (UTF-8 BOM, formula-injection safe) and XLSX (documents + line-items sheets via exceljs).
- **Automations**: rules such as *"When vendor contains Cloudworks and total > ₦500,000 → send to Slack for approval"*, with live match preview; actions for Slack, webhook, Google Sheets, auto-approve and flag-for-review. Webhooks really fire, are HMAC-SHA256 signed and SSRF-guarded.
- **Insights**: spend by month (stacked by category), top vendors and category share, converted to USD/NGN/GBP, each with a table view.
- **Marketing site**: landing, pricing, docs (checks, rules, export columns, webhook signing), changelog and security pages.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    LP[Landing /] --> APP[/app documents + queue/]
    APP --> REV[/app/doc/:id review/]
    APP --> AUTO[/app/automations/]
    APP --> INS[/app/insights/]
  end

  APP -- multipart upload --> UP[POST /api/documents<br/>type, size, page & rate limits]
  UP --> REPO[(Workspace repository<br/>Postgres jsonb or local JSON)]
  UP -- after() --> PIPE[Extraction pipeline<br/>concurrency 2]

  PIPE -->|ANTHROPIC_API_KEY set| CLS[Claude: classify<br/>effort low]
  CLS --> EXT[Claude: extract<br/>zod structured output<br/>retry once if invalid]
  PIPE -->|no key| DEMO[Demo mode<br/>SHA-256 match → precomputed result]
  EXT --> NORM[Normalize + checks<br/>totals · duplicates · confidence]
  DEMO --> NORM
  NORM --> REPO
  NORM --> RULES[Rule engine]

  REV -- PATCH fields / approve --> REPO
  REV -- approve --> RULES
  RULES --> SLACK[Slack incoming webhook]
  RULES --> HOOK[Signed webhook<br/>Zapier · n8n · Make]
  RULES --> SHEETS[Google Sheets<br/>stub]
  REPO --> EXP[CSV / XLSX export]
  REPO --> INS
```

- `src/lib/extraction/`: `claude.ts` (Anthropic SDK calls), `schemas.ts` (zod schemas per document type), `normalize.ts`, `pipeline.ts`, `demo.ts`.
- `src/lib/repository/`: one `Repository` per workspace. Each workspace is a single JSON document stored in Postgres (`jsonb`, compare-and-swap on a revision number so serverless instances can't overwrite each other) when `DATABASE_URL` is set, or in a local file otherwise.
- `src/lib/auth/` and `src/app/(auth)/`: password hashing, signed session tokens, the user store and the sign-in, sign-up and sample-company server actions. `src/proxy.ts` gates `/app`.
- `src/lib/checks.ts`: totals, roll-forward and duplicate checks (derived on every read, so edits re-check instantly).
- `src/lib/integrations/`: rule execution, signed webhook delivery with SSRF protection.
- `src/app/api/`: route handlers for documents, files, export, rules, integrations and workspace reset. Each one returns 401 without a valid session.
- `scripts/`: sample-document generator, screenshot script and cover page.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript (strict) · Tailwind CSS v4 with shadcn-style components · framer-motion · Recharts · zod · Anthropic TypeScript SDK (`claude-opus-5-5`) · pdf.js · pdf-lib · exceljs · Playwright (sample generation and screenshots).

## Running locally

Requires Node 20+ and pnpm.

```bash
pnpm install          # also copies the pdf.js worker into /public
pnpm dev              # http://localhost:3000
```

With no database configured, accounts and workspaces are stored under `.data/`. Open `/login` and choose **Open the sample company**, or create an account and click **Add 8 sample documents**.

To extract your own documents, add a key:

```bash
cp .env.example .env.local
# set ANTHROPIC_API_KEY=sk-ant-...
pnpm dev
```

Other scripts:

```bash
pnpm build && pnpm start     # production build
pnpm lint                    # ESLint
pnpm typecheck               # next typegen + tsc --noEmit
pnpm samples                 # re-render the fictional sample PDFs/PNGs (Playwright)
BASE_URL=http://localhost:3000 pnpm screenshots   # capture /screenshots (resets demo data)
```

Run `pnpm exec playwright install chromium` once before `pnpm samples` or `pnpm screenshots`.

## Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | none | Postgres (Neon) connection string. Stores users, workspaces and uploaded files. Without it, everything goes to `PAPERPILOT_DATA_DIR`. |
| `AUTH_SECRET` | derived from `DATABASE_URL` | Key for signing session cookies. Optional when `DATABASE_URL` is set. |
| `ANTHROPIC_API_KEY` | none | Enables live extraction. Unset = stored results for the bundled samples only. |
| `ANTHROPIC_MODEL` | `claude-opus-5-5` | Model for classification and extraction. |
| `PAPERPILOT_FORCE_DEMO` |: | `1` forces demo mode even with a key (e.g. a public showcase). |
| `MAX_FILE_MB` | `10` | Per-file size limit. |
| `MAX_PDF_PAGES` | `10` | Page limit per PDF. |
| `MAX_FILES_PER_UPLOAD` | `10` | Files per request. |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MINUTES` | `20` / `10` | Extractions per IP per window. |
| `PAPERPILOT_DATA_DIR` | `./.data` (`/tmp/paperpilot` on Vercel) | Local store when there is no database. |
| `ALLOW_PRIVATE_WEBHOOKS` |: | `1` allows webhook targets on private/loopback addresses in production (local testing only). |

## Deploying to Vercel

1. Push the repository to GitHub/GitLab and import it in Vercel (framework preset: Next.js; install command `pnpm install`).
2. Add the environment variables above. For a public portfolio link, either leave `ANTHROPIC_API_KEY` unset or set `PAPERPILOT_FORCE_DEMO=1`, and keep the rate limits low.
3. Deploy. The sample files in `public/samples` are bundled with the API functions via `outputFileTracingIncludes`.

Notes for production use:

- Set `DATABASE_URL` on Vercel. Without it, data lives in `/tmp`, which is per-instance and ephemeral. Uploaded originals are stored in Postgres as base64; move them to Blob/S3 for large volumes.
- The rate limiter is in-memory; use Upstash/Redis for a multi-instance limit.
- Google Sheets sync is a stub that logs the rows it would append. Wire it with a service account (`googleapis`, `spreadsheets.values.append`) in `src/lib/integrations/automation.ts`.
- Slack approvals post to an incoming webhook when a URL is configured, and are simulated (logged in the activity feed) otherwise.
- FX conversion in the Spend view and rules uses fixed reference rates (`src/lib/fx.ts`).

## Screenshots

| | |
|---|---|
| ![Landing](screenshots/landing.png) | ![Upload and queue](screenshots/upload-queue.png) |
| ![Review](screenshots/review.png) | ![Automations](screenshots/automations.png) |
| ![Insights](screenshots/insights.png) | ![Review, dark](screenshots/review-dark.png) |

Mobile: [landing](screenshots/mobile-landing.png) · [documents](screenshots/mobile-documents.png)
