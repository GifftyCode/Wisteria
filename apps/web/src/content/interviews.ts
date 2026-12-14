/** Words and choices for interviews and scorecards. */
export const modes = { video: "Video call", phone: "Phone call", in_person: "In person" } as const;

export const durations = [15, 30, 45, 60, 90, 120];

/** The four points of the scale, weakest first. */
export const scores = ["Not shown", "Some", "Clear", "Strong"];
export const notCovered = "Didn't come up";

export const recommendations = {
  strong_yes: { label: "Strong yes", tone: "sage" },
  yes: { label: "Yes", tone: "sage" },
  no: { label: "No", tone: "honey" },
  strong_no: { label: "Strong no", tone: "blush" },
} as const;

export const scorecardHint =
  "You will see your colleagues' scorecards after you send yours. Once sent, it cannot be changed.";
