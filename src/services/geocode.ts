import { z } from "zod";
import { cities } from "../fixtures/air";
import type { Location } from "./schema";
import { createCache } from "./cache";

const resultsSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country_code: z.string(),
      }),
    )
    .optional(),
});
const cache = createCache<Location[]>(60 * 60 * 1000);
const ncr = new Set([
  "delhi",
  "new delhi",
  "noida",
  "greater noida",
  "gurgaon",
  "gurugram",
  "ghaziabad",
  "faridabad",
]);

export async function geocode(query: string, demo: boolean): Promise<Location[]> {
  const normalized = query.toLowerCase();
  const local = cities.filter(
    (city) => city.name.toLowerCase().includes(normalized) || city.id.includes(normalized),
  );
  if (demo || process.env.DEMO_MODE === "true") return local;
  try {
    const { value } = await cache(normalized, async () => {
      const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
      url.search = new URLSearchParams({ name: query, count: "8", countryCode: "IN" }).toString();
      const response = await fetch(url, {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(3500),
      });
      if (!response.ok) throw new Error("Geocoding provider unavailable");
      const { results = [] } = resultsSchema.parse(await response.json());
      return results
        .filter((city) => city.country_code === "IN")
        .map((city) => ({
          id: String(city.id),
          name: city.name,
          lat: city.latitude,
          lon: city.longitude,
          tz: "Asia/Kolkata",
          region: ncr.has(city.name.toLowerCase()) ? "NCR" : "India",
        }));
    });
    return value.length ? value : local;
  } catch {
    return local;
  }
}
