import { ArrowRight, PlayCircle, Sparkles } from "lucide-react";
import { HeroVisual } from "@/components/landing/hero-visual";
import { Navbar } from "@/components/landing/navbar";
import { Reveal } from "@/components/landing/reveal";
import { DocumentTypes, Developers, Features, FinalCta, Footer, HowItWorks, IntegrationsStrip, Stats } from "@/components/landing/sections";
import { LinkButton } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <section className="relative overflow-hidden">
          <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pt-14 pb-16 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-20 lg:pb-24">
            <div>
              <Reveal>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pr-3 pl-1 text-[13px] text-muted shadow-soft transition-colors hover:text-foreground"
                >
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11.5px] font-semibold text-accent-ink">
                    <Sparkles className="size-3" /> New
                  </span>
                  Field-level confidence on every value
                  <ArrowRight className="size-3.5" />
                </a>
              </Reveal>
              <Reveal delay={0.05}>
                <h1 className="mt-6 text-[48px] leading-[0.98] font-semibold tracking-[-0.045em] text-balance sm:text-[68px] xl:text-[76px]">
                  Paperwork in.
                  <br />
                  <span className="font-display font-normal tracking-[-0.02em] italic">
                    <span className="highlight">Clean data</span>
                  </span>{" "}
                  out.
                </h1>
              </Reveal>
              <Reveal delay={0.1}>
                <p className="mt-6 max-w-xl text-[18px] leading-relaxed text-pretty text-muted sm:text-[19px]">
                  PaperPilot reads invoices, receipts, bank statements and purchase orders with AI, flags anything that doesn&apos;t add up, and sends
                  approved data to your spreadsheets and workflows — in seconds, not afternoons.
                </p>
              </Reveal>
              <Reveal delay={0.15}>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <LinkButton href="/app" size="xl">
                    Try the live demo <ArrowRight />
                  </LinkButton>
                  <LinkButton href="#how-it-works" variant="outline" size="xl">
                    <PlayCircle /> How it works
                  </LinkButton>
                </div>
                <p className="mt-5 text-[13px] text-subtle">No sign-up · 8 fictional sample documents · works without an API key</p>
              </Reveal>
            </div>
            <HeroVisual />
          </div>
        </section>
        <IntegrationsStrip />
        <HowItWorks />
        <Features />
        <DocumentTypes />
        <Stats />
        <Developers />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
