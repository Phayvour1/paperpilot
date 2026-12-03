import "server-only";
import Anthropic, { AnthropicError } from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaContentBlockParam } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import type { z } from "zod";
import { config } from "../config";
import type { DocType } from "../types";
import { ClassificationSchema, EXTRACTION_SCHEMAS, type Classification, type RawExtraction } from "./schemas";

/**
 * Two-step extraction with Claude:
 *   1. classify the document type (cheap, low effort)
 *   2. extract with the zod schema for that type (structured outputs)
 *
 * Each call is validated against its zod schema by the SDK's `parse()` helper and
 * retried once with the validation error if the output does not parse.
 */

// Server-side fallback: if the model declines for policy reasons, the API re-runs the
// request on Anthropic's recommended fallback model inside the same call.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

const SYSTEM_PROMPT = `You are PaperPilot, a meticulous accounts-payable assistant that reads business documents (invoices, receipts, bank statements and purchase orders) and returns structured data.

Rules:
- Copy values exactly as printed. Never invent a value: use null when a field is absent or unreadable.
- Dates are ISO 8601 (YYYY-MM-DD). Amounts are plain numbers in the document's currency.
- Report amounts as printed even when the arithmetic is wrong — downstream checks detect mismatches, so do not "fix" totals.
- confidence is your honest probability (0–1) that the value is correct. Go below 0.8 for anything blurry, handwritten, covered by a stamp, cut off, or inferred rather than read.
- source_text is the verbatim snippet the value came from, so a reviewer can find it on the page.`;

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic();
  return client;
}

export class ExtractionError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
  ) {
    super(message);
    this.name = "ExtractionError";
  }
}

export interface FileInput {
  data: Buffer;
  mimeType: string;
}

function fileBlock(file: FileInput): BetaContentBlockParam {
  const data = file.data.toString("base64");
  if (file.mimeType === "application/pdf") {
    // Cached so the extraction call re-reads the document from the prompt cache.
    return { type: "document", source: { type: "base64", media_type: "application/pdf", data }, cache_control: { type: "ephemeral" } };
  }
  const media_type = file.mimeType as "image/png" | "image/jpeg" | "image/webp";
  return { type: "image", source: { type: "base64", media_type, data }, cache_control: { type: "ephemeral" } };
}

interface StructuredResult<T> {
  data: T;
  model: string;
  attempts: number;
}

async function callStructured<S extends z.ZodType>(
  schema: S,
  file: FileInput,
  instruction: string,
  effort: "low" | "medium" | "high",
): Promise<StructuredResult<z.infer<S>>> {
  let lastProblem = "";

  for (let attempt = 1; attempt <= 2; attempt++) {
    const text =
      attempt === 1
        ? instruction
        : `${instruction}\n\nYour previous answer was rejected because it did not match the required schema (${lastProblem}). Return a complete answer that matches the schema exactly.`;

    try {
      const response = await getClient().beta.messages.parse({
        model: config.model,
        max_tokens: 16000,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        system: SYSTEM_PROMPT,
        output_config: { effort, format: betaZodOutputFormat(schema) },
        messages: [{ role: "user", content: [fileBlock(file), { type: "text", text }] }],
      });

      if (response.stop_reason === "refusal") {
        throw new ExtractionError("The model declined to process this document.");
      }
      if (response.stop_reason === "max_tokens") {
        lastProblem = "the response was cut off at max_tokens";
        continue;
      }
      if (!response.parsed_output) {
        lastProblem = "no structured output was returned";
        continue;
      }
      return { data: response.parsed_output as z.infer<S>, model: response.model, attempts: attempt };
    } catch (error) {
      // Typed API errors (auth, rate limit, overload…) are not output problems — surface them.
      // The SDK has already retried 429/5xx/connection errors with backoff.
      if (error instanceof Anthropic.AuthenticationError) throw new ExtractionError("The Anthropic API key was rejected.");
      if (error instanceof Anthropic.RateLimitError) throw new ExtractionError("Anthropic rate limit reached — try again shortly.", true);
      if (error instanceof Anthropic.BadRequestError) throw new ExtractionError(`The document could not be processed: ${error.message}`);
      if (error instanceof Anthropic.APIError) throw new ExtractionError(`Anthropic API error (${error.status ?? "network"}).`, true);
      if (error instanceof ExtractionError) throw error;
      // Anything else from the SDK here is a structured-output parse/validation failure.
      if (error instanceof AnthropicError) {
        lastProblem = error.message.slice(0, 300);
        continue;
      }
      throw error;
    }
  }
  throw new ExtractionError(`The model returned invalid output twice (${lastProblem}).`);
}

export async function classifyDocument(file: FileInput) {
  return callStructured(
    ClassificationSchema,
    file,
    "Classify this document. Is it an invoice, a receipt, a bank statement or a purchase order?",
    "low",
  ) as Promise<StructuredResult<Classification>>;
}

export async function extractDocument(file: FileInput, docType: DocType) {
  const label = docType.replace("_", " ");
  return callStructured(
    EXTRACTION_SCHEMAS[docType],
    file,
    `This document is a ${label}. Extract every field in the schema and every ${docType === "bank_statement" ? "transaction" : "line item"}, with per-field confidence and the verbatim source text.`,
    "medium",
  ) as Promise<StructuredResult<RawExtraction>>;
}
