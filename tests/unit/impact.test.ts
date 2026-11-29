import { expect, it } from "vitest";
import { baseline, dose, exposureImpact } from "../../src/engine/exposure";
import { emissionsImpact } from "../../src/engine/emissions";
import { buildCandidates } from "../../src/engine/candidates";
import { rankCandidates } from "../../src/engine/rank";

const forecast = Array.from({ length: 24 }, (_, h) => ({ pm25: h === 7 ? 120 : 30 }));
it("matches a hand calculation for a one-hour walk shifted from 07:00 to 11:00", () => {
  const before = { ...baseline, mode: "walk" as const, departure: 7, km: 4 };
  const result = exposureImpact(forecast, before, { ...before, departure: 11 });
  expect(result.doseDeltaUg).toBeCloseTo((120 - 30) * 0.55 * (2 - 0.7));
  expect(result.beforeUg).toBeCloseTo(23 * 30 * 0.7 * 0.55 + 120 * 2 * 0.55);
});

it("prorates trips between hours and rejects incomplete forecast periods", () => {
  const scenario = { ...baseline, mode: "walk" as const, departure: 6.5, km: 4 };
  expect(dose(forecast, scenario)).toBeCloseTo(
    (23 * 30 + 120) * 0.7 * 0.55 + 75 * (2 - 0.7) * 0.55,
  );
  expect(() => dose(forecast.slice(0, 23), scenario)).toThrow(RangeError);
});

it("computes the operational CO₂e change from mode and distance", () => {
  expect(emissionsImpact(baseline, { ...baseline, mode: "metro" }).co2eKg).toBeCloseTo(1.04);
});

it("filters sensitive cycling at 420 and diversifies ranked feasible actions", () => {
  const input = {
    forecast,
    scenario: { ...baseline, km: 4 },
    aqi: 420,
    sensitive: true,
    hasPurifier: true,
    zeroBudget: false,
  };
  expect(buildCandidates({ ...input, aqi: 100 }).map(({ id }) => id)).toContain("cycle");
  const ranked = rankCandidates(buildCandidates(input));
  expect(ranked.map(({ id }) => id)).not.toContain("cycle");
  expect(ranked.slice(0, 3).map(({ family }) => family)).toEqual([
    "routine",
    "indoor",
    "alternative",
  ]);
  expect(
    buildCandidates({ ...input, zeroBudget: true }).every(({ costTier }) => costTier === 0),
  ).toBe(true);
});
