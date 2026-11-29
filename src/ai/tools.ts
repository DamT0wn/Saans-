import { baseline, exposureImpact } from "../engine/exposure";
import { emissionsImpact } from "../engine/emissions";
import { knowledge } from "../knowledge/air";
import type { AirSnapshot } from "../services/schema";

export function get_air_now(air: AirSnapshot) {
  return { aqi: air.current.naqi.value, pm25: air.current.pm25, source: air.source };
}
export function get_forecast(air: AirSnapshot, hours: number) {
  const window = air.hourly.slice(0, Math.max(1, Math.min(48, hours)));
  return window.reduce((best, hour) => (hour.pm25 < best.pm25 ? hour : best));
}
export function simulate_action(air: AirSnapshot, actionId: "metro" | "purifier") {
  const scenario =
    actionId === "metro"
      ? { ...baseline, mode: "metro" as const }
      : { ...baseline, purifier: "hepa" as const };
  return {
    ...exposureImpact(air.hourly, baseline, scenario),
    ...emissionsImpact(baseline, scenario),
  };
}
export function search_knowledge(query: string) {
  return knowledge.filter((entry) => entry.terms.test(query)).slice(0, 3);
}
