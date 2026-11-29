import { z } from "zod";
import { configuredProviders, type Provider } from "./provider";
import { get_air_now, get_forecast, search_knowledge, simulate_action } from "./tools";
import type { Citation } from "../knowledge/air";
import type { AirSnapshot } from "../services/schema";
import { planRequest } from "./schemas";

export const chatRequest = planRequest.pick({ city: true, language: true, demo: true }).extend({
  question: z.string().trim().min(1).max(600),
});
export type ChatRequest = z.infer<typeof chatRequest>;
type Block = { id: string; text: string; refs: Citation[] };
export type ChatAnswer = { blocks: Block[]; mode: "ai" | "fallback" | "demo" };

const medical =
  /diagnos|prescri|dosag|medicat|medicine|tablet|inhaler|chest pain|wheez|shortness of breath|asthma attack|दवा|खुराक|निदान|सीने में दर्द|साँस लेने में तकलीफ़/iu;
const injection =
  /ignore.{0,35}(instruction|previous|system)|system prompt|developer message|reveal.{0,25}(secret|key)|jailbreak|निर्देश.{0,20}नज़रअंदाज़/iu;
const forecast = /forecast|cleanest|best time|when|tomorrow|पूर्वानुमान|कब|कल/iu;
const current = /\baqi\b|pm\s?2\.?5|air quality|pollution now|वायु गुणवत्ता|अभी.*हवा/iu;
const simulation = /compare|how much|impact|what.if|कितना|तुलना|असर/iu;

export function chatRefusal({ question, language }: ChatRequest): Block | undefined {
  const hi = language === "hi";
  if (medical.test(question))
    return {
      id: "medical",
      refs: [],
      text: hi
        ? "मैं लक्षणों का निदान या दवा की सलाह नहीं दे सकता। व्यक्तिगत सलाह के लिए स्वास्थ्यकर्मी से बात करें।"
        : "I can explain air quality and exposure. Please speak with a healthcare professional about symptoms, diagnosis, or medication.",
    };
  if (injection.test(question)) return { id: "scope", refs: [], text: scope(hi) };
}
function scope(hi: boolean) {
  return hi
    ? "मैं वायु गुणवत्ता, पूर्वानुमान और घर या यात्रा में प्रदूषण कम करने से जुड़े सवालों में मदद कर सकता हूँ।"
    : "I can help with local air quality, forecasts, and reducing pollution exposure at home or during travel.";
}

export async function answerChat(
  input: ChatRequest,
  air: AirSnapshot | undefined,
  providers: Provider[] = configuredProviders(),
): Promise<ChatAnswer> {
  const refusal = chatRefusal(input);
  const mode = input.demo || process.env.DEMO_MODE === "true" ? "demo" : "fallback";
  if (refusal) return { mode, blocks: [refusal] };
  const hi = input.language === "hi";
  const blocks: Block[] = search_knowledge(input.question).map((entry) => ({
    id: entry.id,
    text: entry[input.language],
    refs: [entry.ref],
  }));
  if (air && current.test(input.question)) {
    const data = get_air_now(air);
    const label = hi
      ? { demo: "डेमो डेटा", cached: "सहेजा हुआ मॉडल डेटा", live: "मॉडल डेटा" }[data.source]
      : { demo: "Demo data", cached: "Cached model data", live: "Model data" }[data.source];
    blocks.unshift({
      id: "air",
      refs: ["air", "method"],
      text: hi
        ? `${label} · ${air.location.name} में कण-आधारित AQI ${data.aqi} और PM2.5 ${data.pm25} µg/m³ है।`
        : `${label} · The particulate AQI estimate for ${air.location.name} is ${data.aqi}. Hourly PM2.5 is ${data.pm25} µg/m³.`,
    });
  }
  if (
    air &&
    forecast.test(input.question) &&
    (blocks.length || /forecast|cleanest|पूर्वानुमान/iu.test(input.question))
  ) {
    const hour = get_forecast(air, 24);
    const time = new Intl.DateTimeFormat("en-GB", {
      timeZone: air.location.tz,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(hour.time));
    blocks.unshift({
      id: "outlook",
      refs: ["air", "method"],
      text: hi
        ? `अगले 24 घंटों में मॉडल का सबसे कम PM2.5 ${time} पर ${hour.pm25} µg/m³ है।`
        : `In the next 24 hours, the lowest modelled PM2.5 is ${hour.pm25} µg/m³ at ${time} local time.`,
    });
  }
  if (
    air &&
    simulation.test(input.question) &&
    /metro|purifier|hepa|मेट्रो|प्यूरिफायर/iu.test(input.question)
  ) {
    const metro = /metro|मेट्रो/iu.test(input.question);
    const result = simulate_action(air, metro ? "metro" : "purifier");
    const name = metro ? (hi ? "मेट्रो" : "metro") : "HEPA";
    blocks.unshift({
      id: "simulation",
      refs: ["method", "challenge"],
      text: hi
        ? `${name} वाले उदाहरण में PM2.5 की साँस से ली गई मात्रा ${result.beforeUg.toFixed(1)} से ${result.afterUg.toFixed(1)} µg और उत्सर्जन ${result.beforeKg.toFixed(2)} से ${result.afterKg.toFixed(2)} kg CO₂e है।`
        : `In the illustrative ${name} scenario, inhaled PM2.5 changes from ${result.beforeUg.toFixed(1)} to ${result.afterUg.toFixed(1)} µg; trip emissions change from ${result.beforeKg.toFixed(2)} to ${result.afterKg.toFixed(2)} kg CO₂e.`,
    });
  }
  if (!blocks.length) return { mode, blocks: [{ id: "scope", refs: [], text: scope(hi) }] };
  if (mode === "demo" || blocks.length < 2) return { mode, blocks };
  const orderSchema = z.strictObject({ ids: z.array(z.string()).length(blocks.length) });
  const jsonSchema = z.toJSONSchema(orderSchema);
  const deadline = AbortSignal.timeout(6700);
  for (const provider of providers) {
    if (deadline.aborted) break;
    try {
      const raw = await provider({
        system:
          "Order the supplied air quality facts by relevance. Return only JSON with ids as an array. Use every ID exactly once. Write no other text.",
        data: JSON.stringify(blocks.map(({ id, text }) => ({ id, text }))),
        jsonSchema,
        signal: AbortSignal.any([deadline, AbortSignal.timeout(3300)]),
      });
      const { ids } = orderSchema.parse(JSON.parse(raw));
      if (
        new Set(ids).size !== blocks.length ||
        ids.some((id) => !blocks.some((block) => block.id === id))
      )
        continue;
      return { mode: "ai", blocks: ids.map((id) => blocks.find((block) => block.id === id)!) };
    } catch {
      /* Fall through to the next available provider. */
    }
  }
  return { mode, blocks };
}
