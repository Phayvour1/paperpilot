import { cn } from "@/lib/utils";

export function CodeBlock({ title, children, className }: { title?: string; children: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-lg border border-ink-border bg-ink text-ink-foreground", className)}>
      {title && <div className="border-b border-ink-border px-4 py-2 font-mono text-[12px] text-ink-muted">{title}</div>}
      <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed">
        <code>{children}</code>
      </pre>
    </div>
  );
}
