import {
  assumptions,
  midpoint,
  type Age,
  type Home,
  type Mask,
  type Mode,
  type Purifier,
} from "./assumptions";

export type Scenario = {
  age: Age;
  home: Home;
  mode: Mode;
  mask: Mask;
  purifier: Purifier;
  km: number;
  departure: number;
};

export const baseline: Scenario = {
  age: "adult",
  home: "leaky",
  mode: "car",
  mask: "none",
  purifier: "none",
  km: 8,
  departure: 0,
};

export function dose(forecast: readonly { pm25: number }[], scenario: Scenario, hours = 24) {
  if (forecast.length < hours)
    throw new RangeError("Forecast does not cover the simulation period");
  const breathing = midpoint(assumptions.breathing[scenario.age]);
  const home =
    midpoint(assumptions.infiltration[scenario.home]) *
    (1 - midpoint(assumptions.purifier[scenario.purifier]));
  const active = scenario.mode === "walk" || scenario.mode === "cycle" ? scenario.mode : "resting";
  const travel =
    midpoint(assumptions.tripExposure[scenario.mode]) *
    (1 - midpoint(assumptions.mask[scenario.mask])) *
    midpoint(assumptions.activity[active]);
  const end = scenario.departure + scenario.km / midpoint(assumptions.tripSpeed[scenario.mode]);
  return forecast.slice(0, hours).reduce((total, { pm25 }, hour) => {
    const travelling = Math.max(0, Math.min(end, hour + 1) - Math.max(hour, scenario.departure));
    return total + pm25 * breathing * (home * (1 - travelling) + travel * travelling);
  }, 0);
}

export function exposureImpact(
  forecast: Parameters<typeof dose>[0],
  before: Scenario,
  after: Scenario,
) {
  const beforeUg = dose(forecast, before);
  const afterUg = dose(forecast, after);
  const doseDeltaUg = beforeUg - afterUg;
  return {
    beforeUg,
    afterUg,
    doseDeltaUg,
    doseDeltaPct: beforeUg ? (100 * doseDeltaUg) / beforeUg : 0,
  };
}
