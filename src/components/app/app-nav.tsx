"use client";

import { BarChart3, ExternalLink, FileStack, FlaskConical, RotateCcw, Workflow, Zap } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { broadcastRefresh, requestJson, useJson } from "@/lib/client/use-json";
import type { AppStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app", label: "Documents", icon: FileStack, match: (p: string) => p === "/app" || p.startsWith("/app/doc") },
  { href: "/app/automations", label: "Automations", icon: Workflow, match: (p: string) => p.startsWith("/app/automations") },
  { href: "/app/insights", label: "Insights", icon: BarChart3, match: (p: string) => p.startsWith("/app/insights") },
];

export function ModeBadge({ status, className }: { status: AppStatus | undefined; className?: string }) {
  if (!status) return <span className={cn("skeleton inline-block h-5 w-20 rounded-full", className)} />;
  const demo = status.mode === "demo";
  return (
    <span
      title={demo ? "No ANTHROPIC_API_KEY set — extraction replays precomputed results for the bundled samples." : `Live extraction with ${status.model}`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11.5px] font-medium",
        demo ? "border-warning-border bg-warning-soft text-warning" : "border-success/25 bg-success-soft text-success",
        className,
      )}
    >
      {demo ? <FlaskConical className="size-3" /> : <Zap className="size-3" />}
      {demo ? "Demo mode" : "Live · Claude"}
    </span>
  );
}

export function AppNav() {
  const pathname = usePathname();
  const { data: status } = useJson<AppStatus>("/api/status");
  const [resetting, setResetting] = useState(false);

  async function resetDemo() {
    if (!confirm("Reset the demo? This restores the seeded documents, rules and settings.")) return;
    setResetting(true);
    try {
      await requestJson("/api/demo/reset", { method: "POST" });
      broadcastRefresh();
    } finally {
      setResetting(false);
    }
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col border-r border-border bg-surface/70 px-3 py-4 lg:flex">
        <div className="flex items-center justify-between px-2">
          <Link href="/" aria-label="PaperPilot home">
            <Logo />
          </Link>
          <ThemeToggle />
        </div>
        <div className="mt-4 px-2">
          <ModeBadge status={status} />
        </div>
        <nav className="mt-6 space-y-0.5" aria-label="App">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[14px] font-medium transition-colors",
                  active ? "bg-foreground text-background" : "text-muted hover:bg-surface-2 hover:text-foreground",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3">
          <div className="rounded-xl border border-border bg-background p-3.5">
            <div className="text-[12.5px] font-semibold">{status?.mode === "live" ? "Live extraction" : "You're in demo mode"}</div>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              {status?.mode === "live"
                ? `Documents are read by ${status.model}. Limits: ${status.limits.maxFileMb} MB, ${status.limits.maxPdfPages} pages, ${status.limits.rateLimitPerWindow} files / ${status.limits.rateWindowMinutes} min.`
                : "Sample documents replay precomputed Claude results. Add ANTHROPIC_API_KEY to extract your own files."}
            </p>
            <button onClick={resetDemo} disabled={resetting} className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:underline disabled:opacity-50">
              <RotateCcw className={cn("size-3", resetting && "animate-spin")} /> Reset demo data
            </button>
          </div>
          <Link href="/" className="flex items-center gap-1.5 px-2 text-[12px] text-subtle hover:text-foreground">
            <ExternalLink className="size-3" /> Back to the website
          </Link>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-xl lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/" aria-label="PaperPilot home">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <ModeBadge status={status} />
            <ThemeToggle />
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="App">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium",
                  active ? "bg-foreground text-background" : "text-muted",
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
