import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { stageLabels } from "@/content/candidates";
import { formatMoment } from "@/lib/job-format";
import { replyDue } from "@/lib/reply";
import type { ApplicationSummary } from "@/lib/session";

type Props = {
  applications: ApplicationSummary[];
  /** The company's time zone, which decides what counts as overdue. */
  timeZone: string;
  showJob?: boolean;
  /** Shows every reply date, not only those that have arrived. */
  showDue?: boolean;
};

export function ApplicationList({ applications, timeZone, showJob = true, showDue = false }: Props) {
  const now = new Date();

  return (
    <ul className="divide-y divide-lilac">
      {applications.map((application) => {
        const due = application.replyDueAt ? replyDue(application.replyDueAt, now, timeZone) : null;
        return (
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
              <div className="flex flex-wrap gap-2">
                {due && (showDue || due.left <= 0) && <Badge tone={due.tone}>{due.label}</Badge>}
                <Badge>{stageLabels[application.stage]}</Badge>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
