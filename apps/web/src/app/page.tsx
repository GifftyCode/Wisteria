import { Features } from "@/components/marketing/features";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { Pricing } from "@/components/marketing/pricing";
import { SiteHeader } from "@/components/marketing/site-header";
import { Wisteria } from "@/components/marketing/wisteria";

export default function Home() {
  return (
    <div className="relative isolate overflow-hidden">
      <div className="absolute inset-x-0 top-0 -z-10 h-[44rem] bg-linear-to-b from-lilac via-lilac/40 to-transparent" />
      <Wisteria className="absolute top-24 -z-10 hidden w-60 mask-t-from-75% xl:block -left-4" />
      <Wisteria className="absolute top-24 -z-10 hidden w-60 mask-t-from-75% xl:block -right-4 -scale-x-100" />
      <SiteHeader />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <Pricing />
      </main>
    </div>
  );
}
