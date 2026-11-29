export const categories = [
  "good",
  "satisfactory",
  "moderate",
  "poor",
  "veryPoor",
  "severe",
] as const;
export type Category = (typeof categories)[number];

const bands = [
  [0, 50],
  [51, 100],
  [101, 200],
  [201, 300],
  [301, 400],
  [401, 500],
] as const;
// CPCB publishes open-ended Severe bands. The endpoints below are explicit extrapolation assumptions.
const concentration = {
  pm25: [
    [0, 30],
    [31, 60],
    [61, 90],
    [91, 120],
    [121, 250],
    [251, 380],
  ],
  pm10: [
    [0, 50],
    [51, 100],
    [101, 250],
    [251, 350],
    [351, 430],
    [431, 510],
  ],
} as const;
export type Particulate = keyof typeof concentration;

export function subIndex(pollutant: Particulate, average: number) {
  if (!Number.isFinite(average) || average < 0) throw new RangeError("Invalid concentration");
  const rounded = Math.round(average);
  const index = concentration[pollutant].findIndex(([, high]) => rounded <= high);
  if (index === -1) return 500;
  const [low, high] = concentration[pollutant][index];
  const [min, max] = bands[index];
  return Math.round(min + ((max - min) * (rounded - low)) / (high - low));
}

export function rollingNaqi(samples: ReadonlyArray<{ pm25: number; pm10: number }>, end: number) {
  if (!Number.isInteger(end) || end < 23 || end >= samples.length)
    throw new RangeError("24 hourly samples required");
  const window = samples.slice(end - 23, end + 1);
  const mean = (key: Particulate) => window.reduce((sum, sample) => sum + sample[key], 0) / 24;
  const pm25 = subIndex("pm25", mean("pm25"));
  const pm10 = subIndex("pm10", mean("pm10"));
  const value = Math.max(pm25, pm10);
  return {
    value,
    category: categories[bands.findIndex(([, upper]) => value <= upper)],
    driver: pm25 >= pm10 ? ("pm25" as const) : ("pm10" as const),
  };
}
