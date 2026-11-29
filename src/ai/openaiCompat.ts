import { z } from "zod";
import type { Provider } from "./provider";

const endpoints = {
  groq: "https://api.groq.com/openai/v1/chat/completions",
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  ollama: "http://127.0.0.1:11434/v1/chat/completions",
};
export function openaiCompat(
  host: string,
  model: string,
  key: string | undefined,
): Provider | undefined {
  if (host !== "groq" && host !== "openrouter" && host !== "ollama") return;
  if (!key && host !== "ollama") return;
  return async ({ system, data, signal }) => {
    const response = await fetch(endpoints[host], {
      method: "POST",
      redirect: "error",
      signal,
      headers: {
        "Content-Type": "application/json",
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify({
        model,
        max_tokens: 1800,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: data },
        ],
      }),
    });
    if (!response.ok) throw new Error("Compatible provider unavailable");
    return z
      .object({ choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1) })
      .parse(await response.json()).choices[0].message.content;
  };
}
