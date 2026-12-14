import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { evidenceLens } from "@/content/candidates";
import type { Evidence } from "@/lib/session";

export function EvidenceLens({ cvReadable, requirements }: { cvReadable: boolean; requirements: Evidence[] }) {
  return (
    <Card className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-semibold">{evidenceLens.title}</h2>
        <p className="mt-1 text-sm text-muted">{evidenceLens.about}</p>
      </div>
      {!cvReadable && <p className="rounded-2xl bg-honey px-4 py-3 text-sm font-medium">{evidenceLens.unreadable}</p>}
      {/* In the order the job lists them: nothing here ranks or scores anyone. */}
      <ul className="space-y-3">
        {requirements.map((item) => {
          const status = evidenceLens.statuses[item.status];
          return (
            <li key={item.requirement} className="rounded-2xl bg-mist px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 text-sm font-semibold">{item.requirement}</h3>
                <Badge tone={status.tone} className="shrink-0">
                  {status.label}
                </Badge>
              </div>
              {item.quote && (
                <blockquote className="mt-2 border-l-2 border-plum pl-3 text-sm leading-relaxed [overflow-wrap:anywhere]">
                  {item.quote}
                </blockquote>
              )}
              <p className="mt-1.5 text-xs text-muted">
                {item.source && `${evidenceLens.sources[item.source]} · `}
                {item.note}
              </p>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
