import { describe, expect, it } from "vitest";
import { annualMonthsCharged, currencies, formatMoney, plans, priceFor } from "../src/lib/pricing";

describe("pricing", () => {
  it("charges one month at a time on monthly billing", () => {
    expect(priceFor(99, "monthly")).toBe(99);
  });

  it("applies the annual discount", () => {
    expect(priceFor(99, "annual")).toBe(99 * annualMonthsCharged);
  });

  it("formats dollars and naira without decimals", () => {
    expect(formatMoney(1990, "USD")).toBe("$1,990");
    expect(formatMoney(25_000, "NGN")).toBe("₦25,000");
  });

  it("has a positive price in every currency for every paid plan", () => {
    for (const plan of plans) {
      if (typeof plan.price === "string") continue;
      for (const currency of Object.keys(currencies)) {
        expect(plan.price[currency as keyof typeof currencies], `${plan.name} ${currency}`).toBeGreaterThan(0);
      }
    }
  });
});
