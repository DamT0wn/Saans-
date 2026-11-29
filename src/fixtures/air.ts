import { grapStage } from "../engine/grap";
import { rollingNaqi } from "../engine/naqi";
import type { AirSnapshot, Location } from "../services/schema";

export const cities: Location[] = [
  { id: "delhi", name: "New Delhi", lat: 28.6139, lon: 77.209, tz: "Asia/Kolkata", region: "NCR" },
  { id: "noida", name: "Noida", lat: 28.5355, lon: 77.391, tz: "Asia/Kolkata", region: "NCR" },
  { id: "mumbai", name: "Mumbai", lat: 19.076, lon: 72.8777, tz: "Asia/Kolkata", region: "India" },
  {
    id: "bengaluru",
    name: "Bengaluru",
    lat: 12.9716,
    lon: 77.5946,
    tz: "Asia/Kolkata",
    region: "India",
  },
];
export const delhi = cities[0];

export function demoSnapshot(location = delhi): AirSnapshot {
  const date = Date.parse("2026-01-12T02:30:00Z");
  const base =
    ({ delhi: 132, noida: 155, mumbai: 53, bengaluru: 30 } as Record<string, number>)[
      location.id
    ] ?? 65;
  const rows = Array.from({ length: 71 }, (_, i) => {
    const offset = i - 23;
    const hour = (((8 + offset) % 24) + 24) % 24;
    const wave = Math.cos(((hour + 1) * Math.PI) / 12);
    const pm25 = Math.max(
      6,
      Math.round(base + wave * 34 + Math.sin(i / 8) * 10 - Math.max(0, offset) * 0.7),
    );
    return {
      time: new Date(date + offset * 3600000).toISOString(),
      pm25,
      pm10: Math.round(pm25 * 2),
      no2: Math.round(pm25 * 0.34),
      o3: Math.round(42 - wave * 9),
      usAqi: Math.round(35 + 1.05 * pm25),
      temperature: Math.round(19 - wave * 6),
      humidity: Math.round(59 + wave * 10),
      wind: Math.round(9 - wave * 4),
    };
  });
  const hourly = rows.slice(23).map((row, i) => ({ ...row, naqi: rollingNaqi(rows, i + 23) }));
  return {
    location,
    fetchedAt: new Date(date).toISOString(),
    source: "demo",
    current: hourly[0],
    hourly,
    grap: grapStage(hourly[0].naqi.value, location.region === "NCR"),
  };
}
