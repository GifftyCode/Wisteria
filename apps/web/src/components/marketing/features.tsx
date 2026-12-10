import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FairReviewDemo } from "./fair-review-demo";

const tasks = [
  { text: "Reply to Tara about their application", tag: "Due today", tone: "blush" },
  { text: "Add your notes on Monday’s interview", tag: "5 minutes", tone: "honey" },
  { text: "Approve the offer for Jordan", tag: "Ready", tone: "sage" },
] as const;

const waiting = [
  { name: "Tara Mensah", days: 6, promise: 7 },
  { name: "Sam Idowu", days: 3, promise: 7 },
  { name: "Priya Shah", days: 1, promise: 7 },
];

const journey = [
  { step: "Application received", detail: "2 December", state: "done" },
  { step: "Reviewed by the team", detail: "5 December", state: "done" },
  { step: "Interview", detail: "You will hear from us by Friday", state: "now" },
  { step: "Decision", detail: "Expected within two weeks", state: "next" },
] as const;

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
  return (
    <section id="features" aria-labelledby="features-title" className="mx-auto max-w-6xl scroll-mt-8 px-6 pb-28">
      <div className="mx-auto mb-14 max-w-2xl text-center">
        <h2 id="features-title" className="text-balance font-display text-4xl font-semibold leading-tight sm:text-5xl">
          Calm for your team. <span className="block italic text-plum">Kind to candidates.</span>
        </h2>
        <p className="mt-4 text-lg text-muted">Four quiet ideas that change how hiring feels.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <FeatureCard
          className="lg:col-span-3"
          title="Today, not a dashboard"
          text="Open to a short list of what needs you now. The charts are there when you want them."
        >
          <ul className="space-y-2">
            {tasks.map((task) => (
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
          title="Candidate Care"
          text="Set a reply promise once. You are nudged before anyone is left wondering."
        >
          <ul className="space-y-4">
            {waiting.map((person) => (
              <li key={person.name} className="text-sm">
                <div className="mb-1.5 flex justify-between gap-3">
                  <span className="font-semibold">{person.name}</span>
                  <span className="text-muted">
                    day {person.days} of {person.promise}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-lilac" aria-hidden="true">
                  <div className="h-full rounded-full bg-plum" style={{ width: `${(person.days / person.promise) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </FeatureCard>

        <FeatureCard
          className="border border-plum/20 bg-linear-to-b from-lilac to-petal lg:col-span-2"
          title="Open Door tracker"
          text="Candidates see where they stand and when they will next hear from you."
        >
          <ol className="rounded-2xl bg-petal p-5">
            {journey.map((item) => (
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
          title="Fair Review"
          text="One switch hides names and schools while you screen, so the work speaks first. Try it."
        >
          <FairReviewDemo />
        </FeatureCard>
      </div>
    </section>
  );
}
