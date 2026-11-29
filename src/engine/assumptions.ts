function assumption(min: number, max: number, unit: string, source: string) {
  return { min, max, unit, source, isAssumption: true as const };
}

const breathing = "Illustrative breathing rates; activity and individual physiology vary.";
const travel = "Illustrative trip averages; vehicles, routes and local conditions vary.";
const filtration = "Illustrative net reduction at point of exposure; fit and use matter.";
const emissions =
  "Illustrative operational factors per passenger; traffic, fuel and occupancy vary.";

export const assumptions = {
  breathing: {
    child: assumption(0.25, 0.45, "m³/h", breathing),
    adult: assumption(0.45, 0.65, "m³/h", breathing),
    senior: assumption(0.35, 0.55, "m³/h", breathing),
  },
  infiltration: {
    sealed: assumption(0.3, 0.55, "fraction", "Illustrative closed-window infiltration."),
    leaky: assumption(0.55, 0.85, "fraction", "Illustrative leaky-home infiltration."),
  },
  purifier: {
    none: assumption(0, 0, "fraction", filtration),
    basic: assumption(0.15, 0.35, "fraction", filtration),
    hepa: assumption(0.35, 0.65, "fraction", filtration),
  },
  mask: {
    none: assumption(0, 0, "fraction", filtration),
    cloth: assumption(0, 0.15, "fraction", filtration),
    respirator: assumption(0.4, 0.8, "fraction", filtration),
  },
  tripExposure: {
    walk: assumption(1, 1, "fraction", travel),
    cycle: assumption(1, 1, "fraction", travel),
    metro: assumption(0.4, 0.8, "fraction", travel),
    bus: assumption(0.65, 1, "fraction", travel),
    two_wheeler: assumption(0.85, 1, "fraction", travel),
    car: assumption(0.35, 0.7, "fraction", travel),
    carpool: assumption(0.35, 0.7, "fraction", travel),
  },
  tripSpeed: {
    walk: assumption(3, 5, "km/h", travel),
    cycle: assumption(10, 18, "km/h", travel),
    metro: assumption(20, 36, "km/h", travel),
    bus: assumption(12, 24, "km/h", travel),
    two_wheeler: assumption(16, 30, "km/h", travel),
    car: assumption(16, 30, "km/h", travel),
    carpool: assumption(16, 30, "km/h", travel),
  },
  activity: {
    resting: assumption(1, 1, "multiplier", breathing),
    walk: assumption(1.6, 2.4, "multiplier", breathing),
    cycle: assumption(2.4, 3.6, "multiplier", breathing),
  },
  emissions: {
    walk: assumption(0, 0, "kg CO₂e/passenger-km", emissions),
    cycle: assumption(0, 0, "kg CO₂e/passenger-km", emissions),
    metro: assumption(0.02, 0.06, "kg CO₂e/passenger-km", emissions),
    bus: assumption(0.04, 0.09, "kg CO₂e/passenger-km", emissions),
    two_wheeler: assumption(0.06, 0.1, "kg CO₂e/passenger-km", emissions),
    car: assumption(0.12, 0.22, "kg CO₂e/passenger-km", emissions),
    carpool: assumption(
      0.06,
      0.11,
      "kg CO₂e/passenger-km",
      "Illustrative car factor split between two occupants.",
    ),
  },
};

export const midpoint = ({ min, max }: { min: number; max: number }) => (min + max) / 2;
export type Mode = keyof typeof assumptions.tripSpeed;
export type Age = keyof typeof assumptions.breathing;
export type Mask = keyof typeof assumptions.mask;
export type Purifier = keyof typeof assumptions.purifier;
export type Home = keyof typeof assumptions.infiltration;
