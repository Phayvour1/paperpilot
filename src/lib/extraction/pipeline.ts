import "server-only";
import { computeChecks, needsReview } from "../checks";
import { isLiveMode } from "../config";
import { runAutomations } from "../integrations/automation";
import { getRepository } from "../repository";
import { findSample } from "../samples/catalog";
import { readDocumentFile } from "../storage";
import type { DocumentRecord, Extraction, ProcessingStage } from "../types";
import { classifyDocument, extractDocument, ExtractionError } from "./claude";
import { buildDemoExtraction, DEMO_MODEL_LABEL } from "./demo";
import { normalizeExtraction } from "./normalize";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function setStage(id: string, stage: ProcessingStage) {
  await getRepository().updateDocument(id, (d) => ({ ...d, status: "processing", stage }));
}

async function extractLive(doc: DocumentRecord): Promise<Extraction> {
  const file = { data: await readDocumentFile(doc), mimeType: doc.mimeType };
  const started = Date.now();

  await setStage(doc.id, "classifying");
  const classification = await classifyDocument(file);
  if (!classification.data.is_business_document) {
    throw new ExtractionError(`This doesn't look like a business document (${classification.data.reason})`);
  }

  await setStage(doc.id, "extracting");
  const extraction = await extractDocument(file, classification.data.doc_type);

  await setStage(doc.id, "validating");
  return normalizeExtraction(extraction.data, {
    docType: classification.data.doc_type,
    docTypeConfidence: classification.data.confidence,
    model: extraction.model,
    durationMs: Date.now() - started,
    attempts: Math.max(classification.attempts, extraction.attempts),
  });
}

/** Demo mode: replay the precomputed result with realistic stage timing. */
async function extractDemo(doc: DocumentRecord, index: number): Promise<Extraction> {
  const sample = doc.sampleId ? findSample(doc.sampleId) : null;
  const started = Date.now();
  await sleep(250 + index * 350);
  await setStage(doc.id, "classifying");
  await sleep(900 + (index % 3) * 250);
  if (!sample) {
    throw new ExtractionError("Demo mode can only extract the bundled sample documents. Set ANTHROPIC_API_KEY to process your own files.");
  }
  await setStage(doc.id, "extracting");
  await sleep(1500 + sample.items.length * 180);
  await setStage(doc.id, "validating");
  await sleep(500);
  return { ...buildDemoExtraction(sample), model: DEMO_MODEL_LABEL, durationMs: Date.now() - started, attempts: 1 };
}

async function processOne(id: string, index: number) {
  const repo = getRepository();
  const doc = await repo.getDocument(id);
  if (!doc) return;

  try {
    const extraction = isLiveMode() ? await extractLive(doc) : await extractDemo(doc, index);
    const all = await repo.listDocuments();
    const draft: DocumentRecord = { ...doc, extraction };
    const checks = computeChecks(draft, all);
    await repo.updateDocument(id, (d) => ({ ...d, extraction, stage: null, error: null, status: needsReview(checks) ? "needs_review" : "ready" }));
    await runAutomations(id, "extracted");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Extraction failed.";
    await repo.updateDocument(id, (d) => ({ ...d, status: "failed", stage: null, error: message }));
    await repo.addActivity({ documentId: id, kind: "system", status: "failed", title: `Extraction failed: ${doc.fileName}`, detail: message });
  }
}

/** Process a batch with bounded concurrency (2 at a time). */
export async function processDocuments(ids: string[]) {
  const queue = ids.map((id, index) => ({ id, index }));
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await processOne(job.id, job.index % 2);
  };
  await Promise.all([worker(), worker()]);
}
