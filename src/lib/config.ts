import path from "node:path";
import type { AppStatus } from "./types";

/** Server-only configuration, read from the environment with safe defaults. */

const num = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  model: process.env.ANTHROPIC_MODEL || "claude-opus-5-5",
  maxFileMb: num(process.env.MAX_FILE_MB, 10),
  maxPdfPages: num(process.env.MAX_PDF_PAGES, 10),
  maxFilesPerUpload: num(process.env.MAX_FILES_PER_UPLOAD, 10),
  rateLimitPerWindow: num(process.env.RATE_LIMIT_MAX, 20),
  rateWindowMinutes: num(process.env.RATE_LIMIT_WINDOW_MINUTES, 10),
  dataDir: process.env.PAPERPILOT_DATA_DIR || (process.env.VERCEL ? "/tmp/paperpilot" : path.join(process.cwd(), ".data")),
};

/** Live extraction runs only when a key is present and demo mode is not forced. */
export function isLiveMode() {
  return Boolean(process.env.ANTHROPIC_API_KEY) && process.env.PAPERPILOT_FORCE_DEMO !== "1";
}

export function appStatus(): AppStatus {
  const live = isLiveMode();
  return {
    mode: live ? "live" : "demo",
    model: live ? config.model : "demo (precomputed)",
    limits: {
      maxFileMb: config.maxFileMb,
      maxPdfPages: config.maxPdfPages,
      maxFilesPerUpload: config.maxFilesPerUpload,
      rateLimitPerWindow: config.rateLimitPerWindow,
      rateWindowMinutes: config.rateWindowMinutes,
    },
  };
}

export const ACCEPTED_MIME_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"] as const;
export type AcceptedMimeType = (typeof ACCEPTED_MIME_TYPES)[number];
