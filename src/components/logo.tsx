import { cn } from "@/lib/utils";

/** Folded-paper mark with a flight path — the PaperPilot logo. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-7", className)} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-foreground" />
      <path d="M8.5 16.2 23.5 9l-4.6 14.6-4.1-5.2-6.3-2.2Z" className="fill-accent" />
      <path d="m14.8 18.4 8.7-9.4" stroke="currentColor" strokeWidth="1.4" className="text-foreground" />
      <path d="M14.8 18.4v4.4l2.3-2.6" className="fill-accent/70" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <LogoMark />
      <span className="text-[17px]">PaperPilot</span>
    </span>
  );
}
