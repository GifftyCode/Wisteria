import { planContent as copy } from "@/content/plan";
import type { Organisation } from "@/lib/session";

export function TrialNotice({ trial }: { trial: Organisation["trial"] }) {
  if (!trial || (!trial.over && trial.daysLeft > copy.warnFromDays)) return null;
  return (
    <p className="rounded-2xl bg-honey px-4 py-3 text-sm font-medium">
      {trial.over ? copy.trialOver : copy.daysLeft(trial.daysLeft)}
    </p>
  );
}
