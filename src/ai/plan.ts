import { baseline } from "../engine/exposure";
import { buildCandidates } from "../engine/candidates";
import { rankCandidates } from "../engine/rank";
import type { AirSnapshot } from "../services/schema";
import { planKnowledge } from "../knowledge/plan";
import { fallbackPlan, rationale, type Choice } from "./fallbackPlan";
import { planSystem } from "./prompts";
import { configuredProviders, type Provider } from "./provider";
import type { PlanRequest } from "./schemas";
import { validateDraft } from "./validate";

export async function generatePlan(
  snapshot: AirSnapshot,
  input: PlanRequest,
  providers: Provider[] = configuredProviders(),
) {
  const travel = input.travel ?? baseline.mode;
  const travelMode = input.noCar && travel === "car" ? "metro" : travel;
  const lang = input.language === "hi" ? 1 : 0;
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: snapshot.location.tz,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const choices: Choice[] = rankCandidates(
    buildCandidates({
      forecast: snapshot.hourly,
      aqi: snapshot.current.naqi.value,
      sensitive: input.senior || input.sensitive || input.age === "child",
      hasPurifier: !input.noPurifier && input.ownedPurifier !== "none",
      filterType: input.ownedPurifier === "basic" ? "basic" : "hepa",
      zeroBudget: input.zeroBudget,
      scenario: {
        ...baseline,
        mode: travelMode,
        home: input.home ?? baseline.home,
        age: input.senior ? "senior" : (input.age ?? baseline.age),
      },
    }),
  ).map((choice) => ({
    ...choice,
    startTime: formatter.format(new Date(snapshot.hourly[choice.departure].time)),
    knowledgeRefs: [
      choice.family === "indoor" || choice.id === "shift-trip"
        ? "exposure-model"
        : "emissions-model",
    ],
    rationale: rationale[choice.id as keyof typeof rationale][lang],
  }));
  const count = Math.min(6, choices.length);
  let draft = fallbackPlan(choices, input.language, count);
  let mode: "ai" | "fallback" | "demo" = "fallback";
  if (input.demo || process.env.DEMO_MODE === "true") mode = "demo";
  else if (count) {
    const facts = {
      language: input.language,
      itemCount: count,
      category: snapshot.current.naqi.category,
      constraints: {
        noCar: input.noCar,
        zeroBudget: input.zeroBudget,
        noPurifier: input.noPurifier,
        senior: input.senior,
      },
      candidates: choices.map(({ id, family, startTime, rationale, knowledgeRefs, impact }) => ({
        id,
        family,
        startTime,
        rationale,
        knowledgeRefs,
        impact,
      })),
      knowledge: planKnowledge,
    };
    const deadline = AbortSignal.timeout(7600);
    providerLoop: for (const provider of providers) {
      let repair: string | undefined;
      for (let attempt = 0; attempt < 2 && !deadline.aborted; attempt++) {
        let raw: string;
        try {
          raw = await provider({
            system: planSystem,
            data: JSON.stringify({ facts, repair }),
            signal: AbortSignal.any([deadline, AbortSignal.timeout(3300)]),
          });
        } catch {
          break;
        }
        try {
          draft = validateDraft(raw, choices, count, lang === 1);
          mode = "ai";
          break providerLoop;
        } catch {
          repair =
            "Check all candidate IDs, exact time anchors and references, language, families, item count and numeric-free prose.";
        }
      }
    }
  }
  return {
    mode,
    headline: draft.headline,
    unavailable: choices.length === 0,
    snapshotTime: snapshot.current.time,
    snapshotSource: snapshot.source,
    assumptions: {
      distanceKm: baseline.km,
      travelMode,
    },
    items: draft.items.flatMap((item) => {
      const choice = choices.find(({ id }) => id === item.candidateId);
      return choice
        ? [
            {
              ...item,
              title: choice.title,
              family: choice.family,
              effort: choice.effort,
              costTier: choice.costTier,
              impact: choice.impact,
            },
          ]
        : [];
    }),
  };
}
export type Plan = Awaited<ReturnType<typeof generatePlan>>;
