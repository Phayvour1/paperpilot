import { Automations } from "@/components/landing/automations";
import { Checks } from "@/components/landing/checks";
import { FaqSection, FinalCta, PricingPreview } from "@/components/landing/closing";
import { Developers } from "@/components/landing/developers";
import { Hero } from "@/components/landing/hero";
import { ReviewPreview } from "@/components/landing/review-preview";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Checks />
        <ReviewPreview />
        <Automations />
        <Developers />
        <PricingPreview />
        <FaqSection />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
