import { z } from "zod";
import { grapStage } from "../engine/grap";
import { rollingNaqi } from "../engine/naqi";
import { demoSnapshot } from "../fixtures/air";
import { createCache } from "./cache";
import { snapshotSchema, type Location, type AirSnapshot } from "./schema";

const airFields = ["pm2_5", "pm10", "nitrogen_dioxide", "ozone", "us_aqi"] as const;
const weatherFields = ["temperature_2m", "relative_humidity_2m", "wind_speed_10m"] as const;
const hourSchema = z.object({
  hourly: z.object({ time: z.array(z.number().int()) }).catchall(z.array(z.number().nullable())),
});
const cache = createCache<AirSnapshot>(15 * 60 * 1000);

async function request(
  endpoint: string,
  location: Location,
  fields: readonly string[],
  fetcher: typeof fetch,
) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    latitude: String(location.lat),
    longitude: String(location.lon),
    timezone: "GMT",
    timeformat: "unixtime",
    past_hours: "24",
    forecast_hours: "48",
    hourly: fields.join(","),
  }).toString();
  const response = await fetcher(url, {
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw new Error("Air provider unavailable");
  return hourSchema.parse(await response.json()).hourly;
}

async function modeled(location: Location, fetcher: typeof fetch): Promise<AirSnapshot> {
  const [air, weather] = await Promise.all([
    request("https://air-quality-api.open-meteo.com/v1/air-quality", location, airFields, fetcher),
    request("https://api.open-meteo.com/v1/forecast", location, weatherFields, fetcher),
  ]);
  const now = Math.floor(Date.now() / 3600000) * 3600;
  const airIndex = new Map(air.time.map((time, index) => [time, index]));
  const weatherIndex = new Map(weather.time.map((time, index) => [time, index]));
  const value = (data: typeof air, index: number | undefined, field: string) => {
    const sample = index === undefined ? null : data[field]?.[index];
    if (sample == null || !Number.isFinite(sample)) throw new Error("Incomplete model series");
    return sample;
  };
  const rows = Array.from({ length: 71 }, (_, i) => {
    const time = now + (i - 23) * 3600;
    const a = airIndex.get(time);
    const w = weatherIndex.get(time);
    return {
      time: new Date(time * 1000).toISOString(),
      pm25: value(air, a, "pm2_5"),
      pm10: value(air, a, "pm10"),
      no2: value(air, a, "nitrogen_dioxide"),
      o3: value(air, a, "ozone"),
      usAqi: value(air, a, "us_aqi"),
      temperature: value(weather, w, "temperature_2m"),
      humidity: value(weather, w, "relative_humidity_2m"),
      wind: value(weather, w, "wind_speed_10m"),
    };
  });
  const hourly = rows.slice(23).map((row, i) => ({ ...row, naqi: rollingNaqi(rows, i + 23) }));
  return snapshotSchema.parse({
    location,
    fetchedAt: new Date().toISOString(),
    source: "live",
    hourly,
    current: hourly[0],
    grap: grapStage(hourly[0].naqi.value, location.region === "NCR"),
  });
}

export function createAirService(fetcher: typeof fetch = fetch, load = cache) {
  return async function getAir(location: Location, demo = false) {
    if (demo || process.env.DEMO_MODE === "true") return demoSnapshot(location);
    try {
      const key = [location.lat.toFixed(2), location.lon.toFixed(2)].join(",");
      const { value, stale } = await load(key, () => modeled(location, fetcher));
      return {
        ...value,
        location,
        source: stale ? ("cached" as const) : ("live" as const),
        grap: grapStage(value.current.naqi.value, location.region === "NCR"),
      };
    } catch {
      return demoSnapshot(location);
    }
  };
}
export const getAir = createAirService();
