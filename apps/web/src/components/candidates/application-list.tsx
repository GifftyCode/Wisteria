import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { stageLabels } from "@/content/candidates";
import { formatMoment } from "@/lib/job-format";
import type { ApplicationSummary } from "@/lib/session";

export function ApplicationList({ applications, showJob = true }: { applications: ApplicationSummary[]; showJob?: boolean }) {
  return (
    <ul className="divide-y divide-lilac">
      {applications.map((application) => (
        <li key={application.id}>
          <Link
            href={`/candidates/${application.id}`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl py-4 hover:bg-mist"
          >
            <div className="min-w-0">
              <p className="font-semibold">{application.name}</p>
              <p className="text-sm text-muted">
                {[showJob && application.jobTitle, formatMoment(application.createdAt)].filter(Boolean).join(" · ")}
              </p>
            </div>
            <Badge>{stageLabels[application.stage]}</Badge>
          </Link>
        </li>
      ))}
    </ul>
  );
}
