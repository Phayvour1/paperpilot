export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="border-b border-border bg-surface">
      <div className="mx-auto max-w-[1200px] px-5 pt-16 pb-12 sm:px-8 lg:pt-20">
        <p className="text-[13px] font-medium text-primary">{eyebrow}</p>
        <h1 className="mt-3 max-w-[760px] text-[38px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-[48px]">{title}</h1>
        {children && <div className="mt-4 max-w-[640px] text-[16.5px] leading-relaxed text-muted">{children}</div>}
      </div>
    </div>
  );
}
