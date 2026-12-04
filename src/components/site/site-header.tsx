import Link from "next/link";
import { Logo } from "@/components/logo";
import { LinkButton } from "@/components/ui/button";

const LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Docs" },
  { href: "/changelog", label: "Changelog" },
  { href: "/security", label: "Security" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
        <Link href="/" aria-label="PaperPilot home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-6 text-[14px] text-muted md:flex" aria-label="Main">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/login" className="px-2 text-[14px] font-medium text-muted transition-colors hover:text-foreground">
            Sign in
          </Link>
          <LinkButton href="/signup" variant="ink" size="sm">
            Get started
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
