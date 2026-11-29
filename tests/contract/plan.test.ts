import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { generatePlan } from "../../src/ai/plan";
import { planRequest } from "../../src/ai/schemas";
import type { Provider } from "../../src/ai/provider";
import { cities, delhi, demoSnapshot } from "../../src/fixtures/air";
import cases from "../../evals/scenarios.json";
import { summarizeLedger } from "../../src/services/ledger";

beforeEach(() => vi.stubEnv("DEMO_MODE", "false"));
afterEach(() => vi.unstubAllEnvs());
const snapshot = demoSnapshot(delhi);
const input = planRequest.parse({});
const draft = (plan: Awaited<ReturnType<typeof generatePlan>>) => ({
  headline: plan.headline,
  items: plan.items.map(({ candidateId, startTime, why, knowledgeRefs }) => ({
    candidateId,
    startTime,
    why,
    knowledgeRefs,
  })),
});

it("rejects unknown candidates, repairs once and uses the engine fallback", async () => {
  const expected = await generatePlan(snapshot, input, []);
  const forged = draft(expected);
  forged.items[0].candidateId = "unknown";
  const provider = vi.fn<Provider>().mockResolvedValue(JSON.stringify(forged));
  expect(await generatePlan(snapshot, input, [provider])).toEqual(expected);
  expect(provider).toHaveBeenCalledTimes(2);
  expect(JSON.parse(provider.mock.calls[1][0].data).repair).toBeTruthy();
});

it("rejects model figures and keeps engine numbers on an accepted secondary response", async () => {
  const expected = await generatePlan(snapshot, input, []);
  const correct = draft(expected);
  const provider = vi
    .fn<Provider>()
    .mockResolvedValue(JSON.stringify({ ...correct, headline: "Save 80 percent" }));
  const secondary = vi.fn<Provider>().mockResolvedValue(JSON.stringify(correct));
  expect(await generatePlan(snapshot, input, [provider, secondary])).toEqual({
    ...expected,
    mode: "ai",
  });
  expect(provider).toHaveBeenCalledTimes(2);
  expect(secondary).toHaveBeenCalledOnce();
});

it("demo mode never calls a configured provider", async () => {
  const provider = vi.fn<Provider>();
  expect((await generatePlan(snapshot, { ...input, demo: true }, [provider])).mode).toBe("demo");
  expect(provider).not.toHaveBeenCalled();
});

it.each(cases)("checks the $city $language golden scenario", async (settings) => {
  const request = planRequest.parse(settings);
  const city = cities.find(({ id }) => id === request.city);
  const air = demoSnapshot(city);
  const expected = await generatePlan(air, request, []);
  const provider = vi.fn<Provider>().mockResolvedValue(JSON.stringify(draft(expected)));
  const result = await generatePlan(air, request, [provider]);
  expect(result.mode).toBe("ai");
  expect(new Set(result.items.map(({ candidateId }) => candidateId)).size).toBe(
    result.items.length,
  );
  for (const item of result.items) {
    if (air.current.naqi.value > (request.senior ? 300 : 400))
      expect(item.candidateId).not.toBe("cycle");
    expect(item.impact.doseDeltaUg).toBeCloseTo(item.impact.beforeUg - item.impact.afterUg);
    expect(item.impact.co2eKg).toBeCloseTo(item.impact.beforeKg - item.impact.afterKg);
    if (request.language === "hi") expect(item.why).toMatch(/\p{Script=Devanagari}/u);
  }
});

it("summarizes the current day and inclusive trailing week with signed values", () => {
  const row = { candidateId: "carpool", title: "Carpool", doseAvoidedUg: -1, co2eKg: 2 };
  expect(
    summarizeLedger(
      ["2026-11-22", "2026-11-23", "2026-11-29", "2026-11-30"].map((date) => ({ ...row, date })),
      "2026-11-29",
    ),
  ).toEqual({ day: { dose: -1, emissions: 2 }, week: { dose: -2, emissions: 4 } });
});

it.each([
  ["car", "metro"],
  ["walk", "walk"],
  ["bus", "bus"],
] as const)(
  "keeps the right baseline for the no-car option with a %s profile",
  async (travel, expected) => {
    const plan = await generatePlan(snapshot, { ...input, travel, noCar: true }, []);
    expect(plan.assumptions.travelMode).toBe(expected);
    expect(plan.snapshotSource).toBe("demo");
  },
);
