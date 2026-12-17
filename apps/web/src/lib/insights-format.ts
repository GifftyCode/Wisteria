export function formatDays(days: number) {
  if (days < 1) return "Under a day";
  const whole = Math.round(days);
  return `${whole} ${whole === 1 ? "day" : "days"}`;
}

/** A share of a total, as a whole percentage. Something is never rounded down to "0%". */
export function formatShare(part: number, total: number) {
  if (part === 0 || total === 0) return "0%";
  const percent = (part / total) * 100;
  if (percent < 1) return "<1%";
  if (part < total && percent > 99) return ">99%";
  return `${Math.round(percent)}%`;
}
