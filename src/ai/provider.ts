import { gemini } from "./gemini";
import { openaiCompat } from "./openaiCompat";

export type Provider = (input: {
  system: string;
  data: string;
  signal: AbortSignal;
  jsonSchema?: Record<string, unknown>;
}) => Promise<string>;

export function configuredProviders(): Provider[] {
  const { GEMINI_MODEL, GEMINI_API_KEY, COMPAT_PROVIDER, COMPAT_MODEL, COMPAT_API_KEY } =
    process.env;
  const geminiKey = GEMINI_API_KEY || process.env.API_KEY;
  const primary = GEMINI_MODEL && geminiKey ? gemini(GEMINI_MODEL, geminiKey) : undefined;
  const secondary =
    COMPAT_PROVIDER && COMPAT_MODEL
      ? openaiCompat(COMPAT_PROVIDER, COMPAT_MODEL, COMPAT_API_KEY)
      : undefined;
  return [primary, secondary].filter((item): item is Provider => item !== undefined);
}
