import { afterEach, expect, it, vi } from "vitest";
import { createAirService } from "../../src/services/airData";
import { createCache } from "../../src/services/cache";
import { snapshotSchema, type AirSnapshot } from "../../src/services/schema";
import { cities, delhi } from "../../src/fixtures/air";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

it("serves four validated 48-hour demos without outbound requests", async () => {
  const fetcher = vi.fn<typeof fetch>();
  const get = createAirService(fetcher);
  for (const city of cities)
    expect(snapshotSchema.parse(await get(city, true)).source).toBe("demo");
  expect(fetcher).not.toHaveBeenCalled();
});

it("deduplicates the provider pair and serves the previous forecast on refresh failure", async () => {
  vi.stubEnv("DEMO_MODE", "false");
  vi.useFakeTimers();
  const start = Date.parse("2026-01-12T02:00:00Z");
  vi.setSystemTime(start);
  const times = Array.from({ length: 72 }, (_, index) => start / 1000 + (index - 24) * 3600);
  const fetcher = vi.fn<typeof fetch>(async (url) => {
    const fields = new URL(String(url)).searchParams.get("hourly")?.split(",") ?? [];
    return Response.json({
      hourly: {
        time: times,
        ...Object.fromEntries(fields.map((name) => [name, times.map(() => 30)])),
      },
    });
  });
  const get = createAirService(fetcher, createCache<AirSnapshot>(900000));
  const [first, second] = await Promise.all([get(delhi), get(delhi)]);
  expect(first.source).toBe("live");
  expect(first).toEqual(second);
  expect(first.hourly).toHaveLength(48);
  expect(fetcher).toHaveBeenCalledTimes(2);
  vi.setSystemTime(start + 901000);
  fetcher.mockRejectedValue(new Error("provider offline"));
  const stale = await get(delhi);
  expect(stale.source).toBe("cached");
  expect(stale.fetchedAt).toBe(first.fetchedAt);
});
