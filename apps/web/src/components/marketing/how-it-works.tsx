import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { howItWorks } from "@/content/landing";
import { Blossom } from "./blossom";
import { Section } from "./section";

export function HowItWorks() {
  return (
    <Section id="how-it-works" title={howItWorks.title} accent={howItWorks.accent} text={howItWorks.text} className="max-w-5xl">
      <ol className="relative space-y-8 before:absolute before:inset-y-0 before:left-4 before:w-0.5 before:bg-linear-to-b before:from-transparent before:via-plum/30 before:to-transparent md:before:left-1/2 md:before:-translate-x-1/2">
        {howItWorks.steps.map((step, index) => (
          <li key={step.title} className="relative pl-12 md:grid md:grid-cols-2 md:gap-20 md:pl-0">
            <span className="absolute left-0 top-6 rounded-full bg-mist py-1 md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2">
              <Blossom />
            </span>
            <Card className={index % 2 ? "md:col-start-2" : "md:text-right"}>
              <p className="font-display text-lg italic text-plum" aria-hidden="true">
                Step {index + 1}
              </p>
              <h3 className="font-display text-2xl font-semibold">{step.title}</h3>
              <p className="mb-4 mt-2 text-pretty text-muted">{step.text}</p>
              <Badge className="rounded-2xl!">{step.outcome}</Badge>
            </Card>
          </li>
        ))}
      </ol>
    </Section>
  );
}
