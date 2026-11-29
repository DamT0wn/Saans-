import { emissionsImpact } from "./emissions";
import { exposureImpact, type Scenario } from "./exposure";

export const families = ["routine", "indoor", "alternative"] as const;
type Family = (typeof families)[number];
export function eligibleOutdoor(aqi: number, sensitive: boolean, mode: Scenario["mode"]) {
  if (mode !== "walk" && mode !== "cycle") return true;
  return aqi <= (sensitive ? 300 : 400);
}

export type CandidateContext = {
  forecast: readonly { pm25: number }[];
  scenario: Scenario;
  aqi: number;
  sensitive: boolean;
  hasPurifier: boolean;
  filterType?: "basic" | "hepa";
  zeroBudget: boolean;
};

type Action = {
  id: string;
  family: Family;
  title: string;
  effort: number;
  costTier: 0 | 1;
  requires: (context: CandidateContext) => boolean;
  excludedWhen?: (context: CandidateContext) => boolean;
  apply: (scenario: Scenario, best: number, context: CandidateContext) => Scenario;
};

const drives = ({ scenario }: CandidateContext) => scenario.mode === "car" && scenario.km > 0;
const actions: Action[] = [
  {
    id: "shift-trip",
    family: "routine",
    title: "Shift the trip to a lower-PM2.5 hour",
    effort: 1,
    costTier: 0,
    requires: ({ scenario }) => scenario.km > 0,
    excludedWhen: (c) => !eligibleOutdoor(c.aqi, c.sensitive, c.scenario.mode),
    apply: (s, departure) => ({ ...s, departure }),
  },
  {
    id: "combine-errands",
    family: "routine",
    title: "Combine errands to shorten the trip",
    effort: 2,
    costTier: 0,
    requires: drives,
    apply: (s) => ({ ...s, km: s.km * 0.75 }),
  },
  {
    id: "filter-home",
    family: "indoor",
    title: "Run the household purifier",
    effort: 1,
    costTier: 1,
    requires: ({ hasPurifier, scenario }) => hasPurifier && scenario.purifier === "none",
    apply: (s, _best, { filterType }) => ({ ...s, purifier: filterType ?? "hepa" }),
  },
  {
    id: "close-windows",
    family: "indoor",
    title: "Reduce outdoor particle entry through windows",
    effort: 1,
    costTier: 0,
    requires: ({ scenario }) => scenario.home === "leaky",
    apply: (s) => ({ ...s, home: "sealed" }),
  },
  {
    id: "metro",
    family: "alternative",
    title: "Take the metro for the trip",
    effort: 2,
    costTier: 1,
    requires: drives,
    apply: (s) => ({ ...s, mode: "metro" }),
  },
  {
    id: "bus",
    family: "alternative",
    title: "Take the bus for the trip",
    effort: 2,
    costTier: 1,
    requires: drives,
    apply: (s) => ({ ...s, mode: "bus" }),
  },
  {
    id: "carpool",
    family: "alternative",
    title: "Share the car with one other passenger",
    effort: 2,
    costTier: 0,
    requires: drives,
    apply: (s) => ({ ...s, mode: "carpool" }),
  },
  {
    id: "cycle",
    family: "alternative",
    title: "Cycle for a short trip",
    effort: 3,
    costTier: 0,
    requires: (c) => drives(c) && c.scenario.km <= 5,
    excludedWhen: (c) => !eligibleOutdoor(c.aqi, c.sensitive, "cycle"),
    apply: (s) => ({ ...s, mode: "cycle" }),
  },
];

export function buildCandidates(context: CandidateContext) {
  const { forecast, scenario } = context;
  const best = forecast
    .slice(0, 20)
    .reduce((index, hour, i) => (hour.pm25 < forecast[index].pm25 ? i : index), 0);
  return actions
    .filter(
      (action) =>
        action.requires(context) &&
        !action.excludedWhen?.(context) &&
        (!context.zeroBudget || action.costTier === 0),
    )
    .map(({ id, family, title, effort, costTier, apply }) => {
      const after = apply(scenario, best, context);
      return {
        id,
        family,
        title,
        effort,
        costTier,
        departure: after.departure,
        impact: {
          ...exposureImpact(forecast, scenario, after),
          ...emissionsImpact(scenario, after),
        },
      };
    });
}
export type Candidate = ReturnType<typeof buildCandidates>[number];
