import type { Candidate } from "../engine/candidates";
import type { Draft, PlanRequest } from "./schemas";

export const rationale = {
  "shift-trip": [
    "Travelling at a different hour changes the outdoor particle concentration during the trip.",
    "समय बदलने से यात्रा के दौरान बाहरी कणों की सांद्रता बदलती है।",
  ],
  "combine-errands": [
    "A shorter route uses less fuel over the modelled trip.",
    "छोटे रास्ते में यात्रा के लिए कम ईंधन लगता है।",
  ],
  "filter-home": [
    "Filtration reduces the modelled concentration of outdoor particles indoors.",
    "फ़िल्टर घर के अंदर बाहरी कणों की अनुमानित सांद्रता कम करता है।",
  ],
  "close-windows": [
    "Lower infiltration reduces the amount of outdoor particles entering the home.",
    "बाहर की हवा कम आने से घर में कम बाहरी कण प्रवेश करते हैं।",
  ],
  metro: [
    "The model assigns metro trips a lower emissions factor per passenger.",
    "मॉडल में मेट्रो का प्रति यात्री उत्सर्जन कम है।",
  ],
  bus: [
    "The model assigns bus trips a lower emissions factor per passenger.",
    "मॉडल में बस का प्रति यात्री उत्सर्जन कम है।",
  ],
  carpool: [
    "The model shares the car’s emissions between its occupants.",
    "मॉडल कार का उत्सर्जन यात्रियों के बीच बाँटता है।",
  ],
  cycle: [
    "Cycling has no direct operational emissions in this model.",
    "इस मॉडल में साइकिल से सीधे संचालन उत्सर्जन नहीं होता।",
  ],
} satisfies Record<string, [string, string]>;

export type Choice = Candidate & { startTime: string; knowledgeRefs: string[]; rationale: string };

export function fallbackPlan(
  choices: Choice[],
  language: PlanRequest["language"],
  count: number,
): Draft {
  return {
    headline: language === "hi" ? "आज की हवा के लिए विकल्प" : "Options for today’s air",
    items: choices.slice(0, count).map((choice) => ({
      candidateId: choice.id,
      startTime: choice.startTime,
      why: choice.rationale,
      knowledgeRefs: choice.knowledgeRefs,
    })),
  };
}
