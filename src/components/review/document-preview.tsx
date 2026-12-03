"use client";

import { Loader2, Minus, Plus, RotateCw, ScanSearch } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface TextBox {
  /** Normalised (lowercase, no whitespace) text for matching. */
  key: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

interface PageInfo {
  width: number;
  height: number;
  boxes: TextBox[];
}

const RENDER_SCALE = 2;
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, "");

/** Find text boxes for a snippet, joining up to 8 consecutive pdf.js text runs. */
function findBoxes(boxes: TextBox[], snippet: string): TextBox[] {
  const target = norm(snippet);
  if (target.length < 2) return [];
  const hits: TextBox[] = [];
  for (let i = 0; i < boxes.length; i++) {
    let joined = "";
    for (let j = i; j < Math.min(boxes.length, i + 8); j++) {
      joined += boxes[j].key;
      if (joined === target || (joined.includes(target) && j === i)) {
        hits.push(...boxes.slice(i, j + 1));
        i = j;
        break;
      }
      if (!target.startsWith(joined)) break;
    }
  }
  return hits;
}

function PdfPage({ pdf, pageNumber, info, highlight }: { pdf: PDFDocumentProxy; pageNumber: number; info: PageInfo; highlight: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const firstHit = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let task: { cancel: () => void; promise: Promise<void> } | null = null;
    (async () => {
      const page = await pdf.getPage(pageNumber);
      if (cancelled || !canvasRef.current) return;
      const viewport = page.getViewport({ scale: RENDER_SCALE });
      const canvas = canvasRef.current;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      task = page.render({ canvas, viewport });
      await task.promise.catch(() => undefined);
    })();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [pdf, pageNumber]);

  const hits = useMemo(() => (highlight ? findBoxes(info.boxes, highlight) : []), [info.boxes, highlight]);

  useEffect(() => {
    firstHit.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [hits]);

  return (
    <div className="relative w-full overflow-hidden rounded-md bg-white shadow-lift" style={{ aspectRatio: `${info.width} / ${info.height}` }}>
      <canvas ref={canvasRef} className="absolute inset-0 size-full" aria-label={`Page ${pageNumber}`} />
      {hits.map((b, i) => (
        <div
          key={i}
          ref={i === 0 ? firstHit : undefined}
          className="pointer-events-none absolute rounded-[3px] bg-accent/45 ring-2 ring-primary mix-blend-multiply transition-all"
          style={{
            left: `calc(${(b.left / info.width) * 100}% - 3px)`,
            top: `calc(${(b.top / info.height) * 100}% - 2px)`,
            width: `calc(${(b.width / info.width) * 100}% + 6px)`,
            height: `calc(${(b.height / info.height) * 100}% + 4px)`,
          }}
        />
      ))}
    </div>
  );
}

function PdfPreview({ url, highlight, zoom }: { url: string; highlight: string | null; zoom: number }) {
  const [state, setState] = useState<{ pdf: PDFDocumentProxy; pages: PageInfo[] } | { error: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loaded: PDFDocumentProxy | null = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const pdf = await pdfjs.getDocument({ url }).promise;
        loaded = pdf;
        const pages: PageInfo[] = [];
        for (let n = 1; n <= pdf.numPages; n++) {
          const page = await pdf.getPage(n);
          const viewport = page.getViewport({ scale: 1 });
          const text = await page.getTextContent();
          const boxes: TextBox[] = [];
          for (const item of text.items) {
            if (!("str" in item) || !item.str.trim()) continue;
            const tx = pdfjs.Util.transform(viewport.transform, item.transform);
            const fontHeight = Math.hypot(tx[2], tx[3]);
            boxes.push({ key: norm(item.str), left: tx[4], top: tx[5] - fontHeight * 0.9, width: item.width, height: fontHeight * 1.15 });
          }
          pages.push({ width: viewport.width, height: viewport.height, boxes });
        }
        if (!cancelled) setState({ pdf, pages });
      } catch (e) {
        if (!cancelled) setState({ error: e instanceof Error ? e.message : "Could not render PDF" });
      }
    })();
    return () => {
      cancelled = true;
      void loaded?.loadingTask.destroy();
    };
  }, [url]);

  if (!state) {
    return (
      <div className="flex h-[60vh] items-center justify-center text-muted">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }
  if ("error" in state) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-2 text-center text-[13px] text-muted">
        Preview unavailable ({state.error}).
        <a className="text-primary underline" href={url} target="_blank" rel="noreferrer">
          Open the original
        </a>
      </div>
    );
  }
  return (
    <div className="mx-auto space-y-4 transition-[width]" style={{ width: `${zoom * 100}%` }}>
      {state.pages.map((info, i) => (
        <PdfPage key={i} pdf={state.pdf} pageNumber={i + 1} info={info} highlight={highlight} />
      ))}
    </div>
  );
}

export function DocumentPreview({ url, mimeType, highlight, fileName }: { url: string; mimeType: string; highlight: string | null; fileName: string }) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const isPdf = mimeType === "application/pdf";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
        <div className="flex min-w-0 items-center gap-2 text-[12.5px] text-muted">
          <ScanSearch className="size-4 shrink-0" />
          <span className="truncate">{isPdf ? "Hover a field to locate it on the page" : "Original image"}</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))} className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground">
            <Minus className="size-4" />
          </button>
          <span className="w-11 text-center font-mono text-[11.5px] text-muted">{Math.round(zoom * 100)}%</span>
          <button aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))} className="rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground">
            <Plus className="size-4" />
          </button>
          {!isPdf && (
            <button aria-label="Rotate" onClick={() => setRotation((r) => (r + 90) % 360)} className="ml-1 rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-foreground">
              <RotateCw className="size-4" />
            </button>
          )}
        </div>
      </div>
      <div className={cn("min-h-0 flex-1 overflow-auto bg-surface-2/70 p-4 sm:p-6", "[background-image:radial-gradient(var(--border)_1px,transparent_1px)] [background-size:16px_16px]")}>
        {isPdf ? (
          <PdfPreview url={url} highlight={highlight} zoom={zoom} />
        ) : (
          <div className="mx-auto transition-[width]" style={{ width: `${zoom * 100}%` }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- user uploads of arbitrary size; next/image adds nothing here */}
            <img src={url} alt={fileName} className="w-full rounded-md shadow-lift transition-transform" style={{ transform: `rotate(${rotation}deg)` }} />
          </div>
        )}
      </div>
    </div>
  );
}
