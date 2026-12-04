/**
 * Capture the portfolio screenshots with Playwright against a running server.
 *
 *   pnpm build && pnpm start -p 3218        # in one terminal
 *   BASE_URL=http://localhost:3218 pnpm screenshots
 *
 * Resets the demo dataset first, so run it against a local/demo instance only.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium, type Page } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.join(process.cwd(), "screenshots");
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };

interface DocLite {
  id: string;
  fileName: string;
  status: string;
}

async function api<T>(route: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${route}`, init);
  if (!res.ok) throw new Error(`${route} → HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function settle(page: Page, ms = 600) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(ms);
}

async function shot(page: Page, name: string) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file });
  console.log(`✓ ${path.relative(process.cwd(), file)}`);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await api("/api/workspace/reset", { method: "POST" });

  const browser = await chromium.launch();
  const desktop = await browser.newContext({ viewport: DESKTOP, deviceScaleFactor: 1, colorScheme: "light" });
  const page = await desktop.newPage();

  // 1. Landing — wait for the hero animation to reach the "synced" frame.
  await page.goto(`${BASE}/`);
  await settle(page, 300);
  await page.waitForTimeout(900 * 7 + 400);
  await shot(page, "landing.png");

  // 2. Upload + live processing queue.
  await page.goto(`${BASE}/app`);
  await settle(page);
  await page.getByTestId("try-samples").click();
  await page.waitForTimeout(2600);
  await shot(page, "upload-queue.png");

  // Wait for every sample to finish extracting.
  for (let i = 0; i < 60; i++) {
    const { documents } = await api<{ documents: DocLite[] }>("/api/documents");
    if (!documents.some((d) => d.status === "queued" || d.status === "processing")) break;
    await new Promise((r) => setTimeout(r, 1000));
  }
  await page.waitForTimeout(1200);
  await shot(page, "documents.png");

  // 3. Review split view — Harbor & Pine (totals mismatch + low-confidence due date).
  const { documents } = await api<{ documents: DocLite[] }>("/api/documents");
  const harbor = documents.find((d) => d.fileName.startsWith("harbor-pine-print-invoice"));
  if (!harbor) throw new Error("Harbor & Pine sample not found");
  await page.goto(`${BASE}/app/doc/${harbor.id}`);
  await page.getByTestId("totals-warning").waitFor();
  await settle(page, 1500);
  await page.locator("#f-dueDate").hover();
  await page.waitForTimeout(700);
  await shot(page, "review.png");

  // 4. Automations — fill an example endpoint (not saved) so the destination card reads naturally.
  await page.goto(`${BASE}/app/automations`);
  await settle(page);
  await page.locator("#wh-url").fill("https://n8n.brightline.example/webhook/paperpilot");
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  await shot(page, "automations.png");

  // 5. Insights.
  await page.goto(`${BASE}/app/insights`);
  await settle(page, 1500);
  await shot(page, "insights.png");

  // Dark-mode variants of the review screen and landing.
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  await page.goto(`${BASE}/app/doc/${harbor.id}`);
  await page.getByTestId("totals-warning").waitFor();
  await settle(page, 1500);
  await page.locator("#f-dueDate").hover();
  await page.waitForTimeout(500);
  await shot(page, "review-dark.png");
  await page.goto(`${BASE}/`);
  await settle(page, 900 * 7 + 400);
  await shot(page, "landing-dark.png");
  await desktop.close();

  // 6. Mobile.
  const mobile = await browser.newContext({ viewport: MOBILE, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "light" });
  const m = await mobile.newPage();
  await m.goto(`${BASE}/`);
  await settle(m, 900 * 7 + 400);
  await shot(m, "mobile-landing.png");

  await m.goto(`${BASE}/app`);
  await settle(m, 800);
  await m.locator("#documents").evaluate((el) => el.scrollIntoView({ block: "start" }));
  await m.waitForTimeout(600);
  await shot(m, "mobile-documents.png");
  await mobile.close();

  // 7. Cover image (built from scripts/cover.html around the screenshots above).
  const cover = await browser.newContext({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1 });
  const c = await cover.newPage();
  await c.goto(`file://${path.join(process.cwd(), "scripts", "cover.html")}`);
  await c.waitForLoadState("load");
  await c.evaluate(() => document.fonts.ready);
  await c.waitForTimeout(300);
  await shot(c, "cover.png");
  await cover.close();

  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
