import { z } from "zod";
import type { Provider } from "./provider";

const responseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(
            z.object({ text: z.string().optional(), thought: z.boolean().optional() }),
          ),
        }),
      }),
    )
    .min(1),
});

export function gemini(model: string, key: string): Provider {
  return async ({ system, data, signal, jsonSchema }) => {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        redirect: "error",
        signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ parts: [{ text: data }] }],
          generationConfig: {
            responseMimeType: "application/json",
            maxOutputTokens: 1800,
            ...(jsonSchema ? { responseJsonSchema: jsonSchema } : {}),
          },
        }),
      },
    );
    if (!response.ok) throw new Error("Gemini unavailable");
    return responseSchema
      .parse(await response.json())
      .candidates[0].content.parts.filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("");
  };
}
