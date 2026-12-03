/**
 * Render every fictional sample document in the catalog to /public/samples
 * (PDF for invoices/statements/POs, PNG "phone photo" for receipts) and record
 * their SHA-256 hashes so demo mode can recognise them when re-uploaded.
 *
 *   pnpm samples
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { ALL_SAMPLES } from "../src/lib/samples/catalog";
import { renderSample } from "./sample-templates";

const OUT_DIR = path.join(process.cwd(), "public", "samples");
const HASHES = path.join(process.cwd(), "src", "lib", "samples", "hashes.json");

async function main() {
  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: 1.5 });
  const hashes: Record<string, string> = {};

  for (const sample of ALL_SAMPLES) {
    const file = path.join(OUT_DIR, sample.fileName);
    await page.setContent(renderSample(sample), { waitUntil: "load" });
    if (sample.format === "pdf") {
      await page.emulateMedia({ media: "print" });
      await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
    } else {
      await page.emulateMedia({ media: "screen" });
      await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 900, height: 1200 } });
    }
    hashes[createHash("sha256").update(await readFile(file)).digest("hex")] = sample.id;
    console.log(`✓ ${sample.fileName}`);
  }

  await browser.close();
  await writeFile(HASHES, `${JSON.stringify(hashes, null, 2)}\n`);
  console.log(`\nGenerated ${ALL_SAMPLES.length} documents → public/samples`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
