"use client";

import { BarChart3, BookOpen, FileStack, LogOut, RotateCcw, Workflow } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/app/(auth)/actions";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { broadcastRefresh, requestJson } from "@/lib/client/use-json";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/app", label: "Documents", icon: FileStack, match: (p: string) => p === "/app" || p.startsWith("/app/doc") },
  { href: "/app/automations", label: "Automations", icon: Workflow, match: (p: string) => p.startsWith("/app/automations") },
  { href: "/app/insights", label: "Spend", icon: BarChart3, match: (p: string) => p.startsWith("/app/insights") },
];

export type NavUser = { name: string; company: string; sample: boolean };

const initials = (value: string) =>
  value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

function ResetSample() {
  const [busy, setBusy] = useState(false);
  async function reset() {
    if (!confirm("Put the sample company back to how it started? Your changes will be cleared.")) return;
    setBusy(true);
    try {
      await requestJson("/api/workspace/reset", { method: "POST" });
      broadcastRefresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <button onClick={reset} disabled={busy} className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:underline disabled:opacity-50">
      <RotateCcw className={cn("size-3", busy && "animate-spin")} /> Reset data
    </button>
  );
}

export function AppNav({ user }: { user: NavUser }) {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <Link href="/app" aria-label="PaperPilot">
            <Logo />
          </Link>
          <ThemeToggle className="size-8" />
        </div>

        <div className="px-3 pt-3">
          <div className="flex items-center gap-2.5 rounded-md border border-border px-2.5 py-2">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-foreground text-[11px] font-semibold text-background">{initials(user.company)}</span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold">{user.company}</span>
              <span className="block text-[11.5px] text-subtle">{user.sample ? "Sample company" : "Workspace"}</span>
            </span>
          </div>
        </div>

        <nav className="mt-4 space-y-px px-3" aria-label="App">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13.5px] font-medium transition-colors",
                  active ? "bg-surface-2 text-foreground" : "text-muted hover:bg-surface-2/70 hover:text-foreground",
                )}
              >
                <item.icon className={cn("size-4", active ? "text-primary" : "text-subtle")} />
                {item.label}
              </Link>
            );
          })}
          <Link href="/docs" className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13.5px] font-medium text-muted transition-colors hover:bg-surface-2/70 hover:text-foreground">
            <BookOpen className="size-4 text-subtle" />
            API docs
          </Link>
        </nav>

        <div className="mt-auto border-t border-border p-3">
          {user.sample && (
            <div className="mb-3 rounded-md bg-surface-2 p-3">
              <p className="text-[12.5px] font-medium">You&apos;re in a sample company</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-muted">It&apos;s your own copy. Edit, approve and export freely.</p>
              <div className="mt-2 flex items-center gap-3">
                <ResetSample />
                <Link href="/signup" className="text-[12px] font-medium text-foreground hover:underline">
                  Create account
                </Link>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2.5 px-1">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary">{initials(user.name)}</span>
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{user.name}</span>
            <form action={logout}>
              <button type="submit" aria-label="Sign out" title="Sign out" className="flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-foreground">
                <LogOut className="size-3.5" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xl lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/app" aria-label="PaperPilot">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <span className="mr-1 max-w-[140px] truncate text-[12.5px] text-muted">{user.company}</span>
            <ThemeToggle className="size-8" />
            <form action={logout}>
              <button type="submit" aria-label="Sign out" className="flex size-8 items-center justify-center rounded-md text-muted hover:bg-surface-2">
                <LogOut className="size-4" />
              </button>
            </form>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="App">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium", active ? "bg-surface-2 text-foreground" : "text-muted")}
              >
                <item.icon className={cn("size-3.5", active && "text-primary")} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
