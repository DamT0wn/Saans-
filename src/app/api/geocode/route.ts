import { z } from "zod";
import { geocode } from "../../../services/geocode";
import { queryRecord } from "../../../services/schema";

const query = z.strictObject({
  q: z.string().trim().min(2).max(80),
  demo: z.enum(["0", "1"]).optional(),
});

export async function GET(request: Request) {
  const input = query.safeParse(queryRecord(new URL(request.url).searchParams));
  if (!input.success) return Response.json({ error: "Invalid search parameters" }, { status: 400 });
  return Response.json(await geocode(input.data.q, input.data.demo === "1"));
}
