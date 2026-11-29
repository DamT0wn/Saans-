import { z } from "zod";
import { getAir } from "../../../services/airData";
import { coordinates, queryRecord } from "../../../services/schema";
import { cities, delhi } from "../../../fixtures/air";

const base = z.strictObject({ demo: z.enum(["0", "1"]).optional() });
const query = z.union([
  base.extend({ city: z.enum(["delhi", "noida", "mumbai", "bengaluru"]).optional() }),
  base.extend({
    ...coordinates.shape,
    name: z.string().trim().min(1).max(100),
    region: z.enum(["India", "NCR"]).default("India"),
  }),
]);

export async function GET(request: Request) {
  const result = query.safeParse(queryRecord(new URL(request.url).searchParams));
  if (!result.success)
    return Response.json({ error: "Invalid location parameters" }, { status: 400 });
  const input = result.data;
  const location =
    "lat" in input
      ? {
          id: `geo:${input.lat},${input.lon}`,
          name: input.name,
          lat: input.lat,
          lon: input.lon,
          region: input.region,
          tz: "Asia/Kolkata" as const,
        }
      : (cities.find((city) => city.id === input.city) ?? delhi);
  return Response.json(await getAir(location, input.demo === "1"), {
    headers: { "Cache-Control": "no-store" },
  });
}
