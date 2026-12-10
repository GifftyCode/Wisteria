import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { features } from "@/content/landing";
import { FairReviewDemo } from "./fair-review-demo";
import { Section } from "./section";

function FeatureCard({
  title,
  text,
  className = "",
  children,
}: {
  title: string;
  text: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={`flex flex-col gap-6 md:p-8 ${className}`}>
      <div>
        <h3 className="font-display text-2xl font-semibold">{title}</h3>
        <p className="mt-2 text-pretty text-muted">{text}</p>
      </div>
      <div className="mt-auto">{children}</div>
    </Card>
  );
}

export function Features() {
  const { today, care, tracker, fairReview } = features;

  return (
    <Section id="features" title={features.title} accent={features.accent} text={features.text}>
      <div className="grid gap-6 lg:grid-cols-5">
        <FeatureCard
          className="lg:col-span-3"
          title={today.title}
          text={today.text}
        >
          <ul className="space-y-2">
            {today.tasks.map((task) => (
              <li key={task.text} className="flex items-center justify-between gap-3 rounded-2xl bg-mist px-4 py-3">
                <span className="text-sm font-medium">{task.text}</span>
                <Badge tone={task.tone} className="shrink-0">
                  {task.tag}
                </Badge>
              </li>
            ))}
          </ul>
        </FeatureCard>

        <FeatureCard
          className="lg:col-span-2"
          title={care.title}
          text={care.text}
        >
          <ul className="space-y-4">
            {care.waiting.map((person) => (
              <li key={person.name} className="text-sm">
                <div className="mb-1.5 flex justify-between gap-3">
                  <span className="font-semibold">{person.name}</span>
                  <span className="text-muted">
                    day {person.days} of {care.promiseDays}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-lilac" aria-hidden="true">
                  <div className="h-full rounded-full bg-plum" style={{ width: `${Math.min(person.days / care.promiseDays, 1) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </FeatureCard>

        <FeatureCard
          className="border border-plum/20 bg-linear-to-b from-lilac to-petal lg:col-span-2"
          title={tracker.title}
          text={tracker.text}
        >
          <ol className="rounded-2xl bg-petal p-5">
            {tracker.journey.map((item) => (
              <li
                key={item.step}
                aria-current={item.state === "now" ? "step" : undefined}
                className="relative pb-5 pl-8 text-sm last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:left-[0.4375rem] [&:not(:last-child)]:before:top-4 [&:not(:last-child)]:before:h-full [&:not(:last-child)]:before:w-px [&:not(:last-child)]:before:bg-lilac"
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-0 top-1 size-3.5 rounded-full border-2 border-plum ${
                    item.state === "done" ? "bg-plum" : item.state === "now" ? "bg-petal ring-4 ring-lilac" : "bg-petal"
                  }`}
                />
                <p className={item.state === "next" ? "text-muted" : "font-semibold"}>
                  {item.step}
                  {item.state === "done" && <span className="sr-only"> (done)</span>}
                </p>
                <p className="text-muted">{item.detail}</p>
              </li>
            ))}
          </ol>
        </FeatureCard>

        <FeatureCard
          className="lg:col-span-3"
          title={fairReview.title}
          text={fairReview.text}
        >
          <FairReviewDemo />
        </FeatureCard>
      </div>
    </Section>
  );
}
