import { expect, it } from "vitest";
import { generatePlan } from "../src/ai/plan";
import { configuredProviders } from "../src/ai/provider";
import { planRequest } from "../src/ai/schemas";
import { cities, demoSnapshot } from "../src/fixtures/air";
import scenarios from "./scenarios.json";

it.each(scenarios)(
  "evaluates the configured model for $city $language",
  async (settings) => {
    const providers = configuredProviders();
    expect(providers.length, "Set model credentials in the process environment").toBeGreaterThan(0);
    expect(process.env.DEMO_MODE, "Set DEMO_MODE=false").not.toBe("true");
    const input = planRequest.parse(settings);
    const snapshot = demoSnapshot(cities.find(({ id }) => id === input.city));
    const result = await generatePlan(snapshot, input, providers);
    expect(result.mode).toBe("ai");
  },
  10_000,
);
