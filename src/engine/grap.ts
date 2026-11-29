// Verify these thresholds against the latest CAQM schedule before updating.
export function grapStage(aqi: number, inNcr: boolean): 1 | 2 | 3 | 4 | null {
  if (!inNcr || aqi <= 200) return null;
  if (aqi > 450) return 4;
  if (aqi > 400) return 3;
  return aqi > 300 ? 2 : 1;
}
