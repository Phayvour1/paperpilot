"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CloudUpload, FileStack, Loader2, X } from "lucide-react";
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
      setMessages([{ tone: "error", text: "Upload failed. Check your connection and try again." }]);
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
      setMessages([{ tone: "error", text: e instanceof Error ? e.message : "Could not add the sample documents." }]);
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
    <div className="rounded-lg border border-border bg-surface">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "m-1.5 flex flex-col gap-4 rounded-md border border-dashed px-4 py-4 transition-colors sm:flex-row sm:items-center",
          dragging ? "border-primary bg-primary-soft" : "border-border-strong",
        )}
      >
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-md", dragging ? "bg-primary text-primary-foreground" : "bg-surface-2 text-muted")}>
          {busy === "upload" ? <Loader2 className="size-5 animate-spin" /> : <CloudUpload className="size-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-medium">{dragging ? "Drop to upload" : "Drop invoices, receipts, statements or purchase orders"}</p>
          <p className="mt-0.5 text-[12.5px] text-muted">
            PDF, PNG, JPG or WebP{limits ? `, up to ${limits.maxFileMb} MB and ${limits.maxPdfPages} pages each, ${limits.maxFilesPerUpload} at a time` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={trySamples} disabled={busy !== null} data-testid="try-samples">
            {busy === "samples" ? <Loader2 className="animate-spin" /> : <FileStack />}
            Add {SAMPLE_COUNT} sample documents
          </Button>
          <Button variant="ink" size="sm" onClick={() => input.current?.click()} disabled={busy !== null}>
            Upload files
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
      </div>
      <AnimatePresence>
        {messages.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="px-1.5 pb-1.5">
            <div className="space-y-1 rounded-md border border-danger/25 bg-danger-soft p-2.5 text-[12.5px] text-danger">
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
