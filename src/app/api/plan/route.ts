import { generatePlan, type Plan } from "../../../ai/plan";
import { planRequest } from "../../../ai/schemas";
import { cities, delhi } from "../../../fixtures/air";
import { getAir } from "../../../services/airData";
import { createCache } from "../../../services/cache";
import { readJson } from "../../../services/http";
import { rateLimit } from "../../../services/rateLimit";

const load = createCache<Plan>(5 * 60_000);
const limit = rateLimit(12);
export async function POST(request: Request) {
  const blocked = limit(request);
  if (blocked) return blocked;
  const body = await readJson(request);
  if (body instanceof Response) return body;
  const result = planRequest.safeParse(body.value);
  if (!result.success) return Response.json({ error: "Invalid plan settings" }, { status: 400 });
  const input = result.data;
  const air = await getAir(cities.find(({ id }) => input.city === id) ?? delhi, input.demo);
  const { value } = await load(JSON.stringify([input, air.fetchedAt, air.source]), () =>
    generatePlan(air, input),
  );
  return Response.json(value, { headers: { "Cache-Control": "no-store" } });
}
