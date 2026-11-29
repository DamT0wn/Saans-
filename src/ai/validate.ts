import type { Choice } from "./fallbackPlan";
import { draftSchema } from "./schemas";

const unsupported =
  /[\p{N}\p{S}<>]|\b(?:diagnos\w*|dosage|medication|prescri\w*|cure|guarantee\w*)\b|दवा|खुराक|इलाज/iu;

export function validateDraft(raw: string, choices: Choice[], count: number, hindi: boolean) {
  if (raw.length > 16000) throw new Error("Response too long");
  const draft = draftSchema.parse(JSON.parse(raw) as unknown);
  if (draft.items.length !== count) throw new Error("Wrong item count");
  const prose = [draft.headline, ...draft.items.map(({ why }) => why)];
  if (
    prose.some(
      (value) => unsupported.test(value) || (hindi && !/\p{Script=Devanagari}/u.test(value)),
    )
  ) {
    throw new Error("Invalid language or unsupported prose");
  }
  const ids = new Set<string>();
  const families = new Set<string>();
  for (const item of draft.items) {
    const choice = choices.find(({ id }) => id === item.candidateId);
    if (!choice || ids.has(item.candidateId)) throw new Error("Unknown or duplicate candidate");
    if (item.startTime !== choice.startTime) throw new Error("Invalid time anchor");
    if (item.knowledgeRefs.join(",") !== choice.knowledgeRefs.join(","))
      throw new Error("Invalid references");
    ids.add(choice.id);
    families.add(choice.family);
  }
  if (families.size !== new Set(choices.map(({ family }) => family)).size)
    throw new Error("Missing family");
  return draft;
}
