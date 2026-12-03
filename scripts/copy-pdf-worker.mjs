// Copies the pdf.js worker into /public so the review screen can load it without bundler magic.
import { copyFileSync, existsSync } from "node:fs";

const from = "node_modules/pdfjs-dist/build/pdf.worker.min.mjs";
if (existsSync(from)) copyFileSync(from, "public/pdf.worker.min.mjs");
