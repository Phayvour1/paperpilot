"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CloudUpload, FileImage, FileText, Loader2, Sparkles, X } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { broadcastRefresh, requestJson } from "@/lib/client/use-json";
import type { AppStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  status: AppStatus | undefined;
  onCreated: (ids: string[]) => void;
}

const SAMPLE_COUNT = 8;

export function UploadPanel({ status, onCreated }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState<"upload" | "samples" | null>(null);
  const [messages, setMessages] = useState<{ tone: "error" | "info"; text: string }[]>([]);

  async function upload(files: File[]) {
    if (!files.length) return;
    setBusy("upload");
    setMessages([]);
    const form = new FormData();
    files.forEach((f) => form.append("files", f));
    try {
      const res = await fetch("/api/documents", { method: "POST", body: form });
      const body = (await res.json()) as { created?: string[]; rejected?: { fileName: string; reason: string }[]; error?: string };
      if (body.created?.length) onCreated(body.created);
      const notes: { tone: "error" | "info"; text: string }[] = [];
      if (body.error && !body.rejected?.length) notes.push({ tone: "error", text: body.error });
      body.rejected?.forEach((r) => notes.push({ tone: "error", text: `${r.fileName}: ${r.reason}` }));
      setMessages(notes);
      broadcastRefresh();
    } catch {
      setMessages([{ tone: "error", text: "Upload failed — check your connection and try again." }]);
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  async function trySamples() {
    setBusy("samples");
    setMessages([]);
    try {
      const body = await requestJson<{ created: string[] }>("/api/documents/samples", { method: "POST", body: JSON.stringify({}) });
      onCreated(body.created);
      broadcastRefresh();
    } catch (e) {
      setMessages([{ tone: "error", text: e instanceof Error ? e.message : "Could not queue samples." }]);
    } finally {
      setBusy(null);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void upload(Array.from(e.dataTransfer.files));
  }

  const limits = status?.limits;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-surface shadow-soft">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "relative m-2 flex flex-1 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors",
          dragging ? "border-primary bg-primary-soft" : "border-border-strong bg-background/60",
        )}
      >
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
        <motion.div animate={dragging ? { scale: 1.08, y: -4 } : { scale: 1, y: 0 }} className="relative flex items-center gap-2">
          <span className="flex size-10 -rotate-6 items-center justify-center rounded-xl border border-border bg-surface text-muted shadow-soft">
            <FileImage className="size-5" />
          </span>
          <span className="flex size-12 items-center justify-center rounded-xl bg-foreground text-background shadow-lift">
            {busy === "upload" ? <Loader2 className="size-5 animate-spin" /> : <CloudUpload className="size-5" />}
          </span>
          <span className="flex size-10 rotate-6 items-center justify-center rounded-xl border border-border bg-surface text-muted shadow-soft">
            <FileText className="size-5" />
          </span>
        </motion.div>
        <div className="relative mt-4 text-[15px] font-semibold">Drop invoices, receipts, statements or POs</div>
        <p className="relative mt-1 text-[13px] text-muted">
          PDF, PNG, JPG or WebP{limits ? ` · up to ${limits.maxFileMb} MB and ${limits.maxPdfPages} pages · ${limits.maxFilesPerUpload} files at once` : ""}
        </p>
        <div className="relative mt-5 flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => input.current?.click()} disabled={busy !== null}>
            Browse files
          </Button>
          <Button onClick={trySamples} disabled={busy !== null} data-testid="try-samples">
            {busy === "samples" ? <Loader2 className="animate-spin" /> : <Sparkles />}
            Process {SAMPLE_COUNT} sample documents
          </Button>
        </div>
        <input
          ref={input}
          type="file"
          multiple
          accept="application/pdf,image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => void upload(Array.from(e.target.files ?? []))}
        />
        {status?.mode === "demo" && (
          <p className="relative mt-4 max-w-sm text-[12px] text-subtle">
            Demo mode recognises the bundled samples (including re-uploads of them). Your own files need an API key.
          </p>
        )}
      </div>
      <AnimatePresence>
        {messages.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="px-3 pb-3">
            <div className="space-y-1 rounded-lg border border-danger/25 bg-danger-soft p-2.5 text-[12.5px] text-danger">
              {messages.map((m, i) => (
                <div key={i} className="flex items-start justify-between gap-2">
                  <span>{m.text}</span>
                  {i === 0 && (
                    <button aria-label="Dismiss" onClick={() => setMessages([])}>
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
