import { assumptions, midpoint } from "./assumptions";
import type { Scenario } from "./exposure";

export function tripEmissions(trip: Pick<Scenario, "km" | "mode">) {
  return trip.km * midpoint(assumptions.emissions[trip.mode]);
}

export function emissionsImpact(before: Scenario, after: Scenario) {
  const beforeKg = tripEmissions(before);
  const afterKg = tripEmissions(after);
  return { beforeKg, afterKg, co2eKg: beforeKg - afterKg };
}
