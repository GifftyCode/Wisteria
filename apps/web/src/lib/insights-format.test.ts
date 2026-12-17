import { expect, it } from "vitest";
import { formatDays, formatShare } from "./insights-format";

it.each([
  [0.3, "Under a day"],
  [1.2, "1 day"],
  [12.6, "13 days"],
])("shows %s days as %s", (days, text) => {
  expect(formatDays(days)).toBe(text);
});

it.each([
  [0, 0, "0%"],
  [1, 500, "<1%"],
  [499, 500, ">99%"],
  [1, 3, "33%"],
  [3, 3, "100%"],
])("shows %i of %i as %s", (part, total, text) => {
  expect(formatShare(part, total)).toBe(text);
});
