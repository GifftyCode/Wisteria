import { describe, expect, it } from "vitest";
import { journeyStates } from "../src/lib/tracker";

const states = (...args: Parameters<typeof journeyStates>) => journeyStates(...args).map((item) => item.state);

describe("the candidate's journey", () => {
  it("marks where they are", () => {
    expect(states("review", null)).toEqual(["done", "now", "next", "next"]);
  });

  it("has no current step once the application is closed", () => {
    expect(states("decision", "not_going_forward")).toEqual(["done", "done", "done", "done"]);
    expect(states("review", "withdrawn")).toEqual(["done", "done", "next", "next"]);
  });
});
