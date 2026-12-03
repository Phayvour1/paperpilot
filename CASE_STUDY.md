# Case study: PaperPilot — AI document extraction & automation

*A portfolio demo I built end to end. The company names and sample documents are fictional.*

## Problem

Finance teams still retype invoices, receipts and statements into spreadsheets. It's slow, and the costly errors — totals that don't add up, an invoice paid twice, a misread due date — slip through.

## Solution

I built PaperPilot: drop in documents, get verified data out. Claude classifies each PDF or photo and extracts a typed schema with a confidence score and source text per field. The app checks the maths, looks for duplicates, and puts anything uncertain in front of a human in a side-by-side review screen.

## Key features

- Multi-file upload with a live processing queue
- Field-level confidence; low-confidence values highlighted with where they were read
- Totals and bank roll-forward checks, duplicate detection
- Review, edit, approve or reject with a full audit trail
- Rules like "vendor = X and total > ₦500,000 → Slack approval"
- CSV/Excel export, signed webhooks for Zapier, n8n and Make, spend insights
- Demo mode, rate limits and file caps to keep API costs predictable

## Tech stack

Next.js (App Router), TypeScript, Tailwind, framer-motion, Recharts, zod, the Anthropic SDK with structured outputs, pdf.js, exceljs and Playwright.

## What a client gets

A working pipeline: typed schemas you can extend, a storage layer you can point at your own database, and integrations with the tools your team already uses. I adapt the fields, checks and rules to your documents and approval flow, then deploy it on your infrastructure.
