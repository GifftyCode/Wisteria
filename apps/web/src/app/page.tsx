import { ClosingBanner } from "@/components/marketing/closing-banner";
import { Features } from "@/components/marketing/features";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { Pricing } from "@/components/marketing/pricing";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { Wisteria } from "@/components/marketing/wisteria";
import { sections, type SectionId } from "@/content/site";

const sectionComponents: Record<SectionId, React.ComponentType> = {
  features: Features,
  "how-it-works": HowItWorks,
  pricing: Pricing,
};

const flowers = "absolute top-24 -z-10 hidden w-60 mask-t-from-75% xl:block";

export default function Home() {
  return (
    <div className="relative isolate overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-[44rem] bg-linear-to-b from-lilac via-lilac/40 to-transparent" />
      <Wisteria className={`${flowers} -left-4`} />
      <Wisteria className={`${flowers} -right-4 -scale-x-100`} />
      <SiteHeader />
      <main>
        <Hero />
        {sections.map((id) => {
          const SectionComponent = sectionComponents[id];
          return <SectionComponent key={id} />;
        })}
        <ClosingBanner />
      </main>
      <SiteFooter />
    </div>
  );
}
