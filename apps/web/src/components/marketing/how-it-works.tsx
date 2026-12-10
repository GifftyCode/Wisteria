import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Blossom } from "./blossom";

const steps = [
  {
    title: "Open the role",
    text: "Describe the job once, agree what really matters and publish it to your own careers page.",
    outcome: "Your team agrees the requirements first",
  },
  {
    title: "Welcome applicants",
    text: "Every application lands in one place, and each person is told what happens next.",
    outcome: "Nobody applies into silence",
  },
  {
    title: "Decide together",
    text: "Review the evidence, interview with shared scorecards and compare notes side by side.",
    outcome: "Reasons are recorded, not just verdicts",
  },
  {
    title: "Make the offer",
    text: "Approve, send and track the offer, then let everyone else know with kindness.",
    outcome: "Everyone gets an answer",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="mx-auto max-w-5xl scroll-mt-8 px-6 pb-28">
      <div className="mx-auto mb-14 max-w-2xl text-center">
        <h2 id="how-title" className="text-balance font-display text-4xl font-semibold leading-tight sm:text-5xl">
          From open role <span className="block italic text-plum">to warm welcome.</span>
        </h2>
        <p className="mt-4 text-lg text-muted">Four steps, one gentle thread.</p>
      </div>

      <ol className="relative space-y-8 before:absolute before:inset-y-0 before:left-4 before:w-0.5 before:bg-linear-to-b before:from-transparent before:via-plum/30 before:to-transparent md:before:left-1/2 md:before:-translate-x-1/2">
        {steps.map((step, index) => (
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
    </section>
  );
}
