import { families, type Candidate } from "./candidates";

export function rankCandidates(candidates: Candidate[]) {
  const doseScale = Math.max(1, ...candidates.map(({ impact: i }) => Math.abs(i.doseDeltaUg)));
  const emissionScale = Math.max(1, ...candidates.map(({ impact: i }) => Math.abs(i.co2eKg)));
  const score = ({ impact, effort, costTier }: Candidate) =>
    (impact.doseDeltaUg / doseScale + impact.co2eKg / emissionScale) / (effort + costTier);
  const sorted = candidates
    .filter((item) => score(item) > 0)
    .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
  const varied = families.flatMap((family) => {
    const candidate = sorted.find((item) => item.family === family);
    return candidate ? [candidate] : [];
  });
  const ids = new Set(varied.map(({ id }) => id));
  return [...varied, ...sorted.filter(({ id }) => !ids.has(id))];
}
