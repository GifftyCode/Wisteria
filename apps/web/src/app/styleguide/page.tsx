import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Style guide" };

const colours = [
  ["ink", "bg-ink"],
  ["iris", "bg-iris"],
  ["plum", "bg-plum"],
  ["lilac", "bg-lilac"],
  ["mist", "bg-mist"],
  ["petal", "bg-petal"],
  ["muted", "bg-muted"],
  ["blush", "bg-blush"],
  ["sage", "bg-sage"],
  ["honey", "bg-honey"],
] as const;

export default function StyleGuide() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-12">
      <h1 className="font-display text-4xl font-semibold">Style guide</h1>

      <Card>
        <h2 className="mb-4 font-display text-xl font-semibold">Colour</h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {colours.map(([name, bg]) => (
            <li key={name} className="text-sm font-medium">
              <div className={`mb-2 h-20 rounded-2xl border border-lilac ${bg}`} />
              {name}
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-xl font-semibold">Type</h2>
        <p className="font-display text-3xl">Good morning, Ada.</p>
        <p className="text-muted">Three things need you today. Everything else can wait.</p>
      </Card>

      <Card>
        <h2 className="mb-4 font-display text-xl font-semibold">Buttons and badges</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button>Shortlist</Button>
          <Button variant="secondary">Review CV</Button>
          <Button variant="ghost">Cancel</Button>
          <Button disabled>Disabled</Button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge>Applied</Badge>
          <Badge tone="blush">Reply due today</Badge>
          <Badge tone="honey">? Unclear</Badge>
          <Badge tone="sage">✓ Found</Badge>
        </div>
      </Card>
    </main>
  );
}
