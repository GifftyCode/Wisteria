import { expect, it } from "vitest";
import { plans as enforced } from "../../../api/src/modules/plans/plans";
import { plans as advertised } from "./pricing";

const limited = Object.values(enforced).filter((plan) => plan.jobs !== null);

it.each(limited)("$name advertises the limits the API enforces", ({ name, jobs, members }) => {
  const features = advertised.find((plan) => plan.name === name)?.features;
  expect(features).toContain(`${jobs} active ${jobs === 1 ? "job" : "jobs"}`);
  expect(features).toContain(`${members} team members`);
});
