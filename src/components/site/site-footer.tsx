import Link from "next/link";
import { Logo } from "@/components/logo";

const COLUMNS = [
  { title: "Product", links: [["Overview", "/#product"], ["Pricing", "/pricing"], ["Changelog", "/changelog"], ["Sample company", "/login"]] },
  { title: "Developers", links: [["Webhooks", "/docs#webhooks"], ["Export formats", "/docs#exports"], ["Rules", "/docs#rules"], ["Limits", "/docs#limits"]] },
  { title: "Company", links: [["Security", "/security"], ["Sign in", "/login"], ["Create account", "/signup"]] },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-3 max-w-[260px] text-[13.5px] leading-relaxed text-muted">Accounts payable paperwork, read and checked before it reaches your books.</p>
        </div>
        {COLUMNS.map((column) => (
          <div key={column.title}>
            <p className="text-[13px] font-semibold">{column.title}</p>
            <ul className="mt-3 space-y-2 text-[13.5px] text-muted">
              {column.links.map(([label, href]) => (
                <li key={label}>
                  <Link href={href} className="hover:text-foreground">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 px-5 py-5 text-[12.5px] text-subtle sm:px-8">
          <span>© 2026 PaperPilot</span>
          <span>Companies in the sample workspace are fictional.</span>
        </div>
      </div>
    </footer>
  );
}
