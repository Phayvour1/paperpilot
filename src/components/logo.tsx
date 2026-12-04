import { cn } from "@/lib/utils";

/** A ledger sheet with its corner folded and a tick through the total line. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={cn("size-6", className)} aria-hidden="true">
      <path d="M5 3.5h12.5L23 9v15.5H5z" className="fill-foreground" />
      <path d="M17.5 3.5V9H23" className="fill-primary" />
      <path d="M9 12.5h6M9 16h10" className="stroke-background" strokeWidth="1.6" strokeLinecap="square" />
      <path d="m9.2 20.2 2 1.9 3.9-4" className="stroke-primary" strokeWidth="1.9" fill="none" strokeLinecap="square" />
    </svg>
  );
}

export function Logo({ className, wordmarkClassName }: { className?: string; wordmarkClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      <span className={cn("text-[16.5px] font-semibold tracking-[-0.03em]", wordmarkClassName)}>paperpilot</span>
    </span>
  );
}
