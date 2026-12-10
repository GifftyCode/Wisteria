import { buttonClasses } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EvidenceDemo } from "./evidence-demo";

export function Hero() {
  return (
    <section className="relative mx-auto max-w-6xl px-6 pb-24 pt-10 text-center sm:pt-16">
      <Badge className="mb-6 border border-plum/20 bg-petal! px-4 py-1.5">Recruitment, gently done</Badge>
      <h1 className="mx-auto max-w-3xl text-balance font-display text-[2.6rem] font-semibold leading-[1.1] sm:text-7xl">
        Hire with care.
        <span className="block italic text-plum">Decide with proof.</span>
      </h1>
      <p className="mx-auto mt-6 max-w-xl text-pretty text-lg text-muted">
        One calm place to post jobs, meet candidates and make offers, where AI shows its evidence and your team makes
        every decision.
      </p>
      <a href="#evidence-lens" className={buttonClasses("primary", "mt-8 px-8 py-4 shadow-soft")}>
        Try the Evidence Lens
      </a>

      <div id="evidence-lens" className="mx-auto mt-16 max-w-4xl scroll-mt-8">
        <EvidenceDemo />
        <p className="mt-4 text-sm text-muted">No mystery match score. No automatic rejections.</p>
      </div>
    </section>
  );
}
