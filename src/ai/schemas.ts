import { z } from "zod";

export const planRequest = z.strictObject({
  city: z.enum(["delhi", "noida", "mumbai", "bengaluru"]).default("delhi"),
  language: z.enum(["en", "hi"]).default("en"),
  demo: z.boolean().default(false),
  noCar: z.boolean().default(false),
  zeroBudget: z.boolean().default(false),
  noPurifier: z.boolean().default(false),
  senior: z.boolean().default(false),
  age: z.enum(["child", "adult", "senior"]).optional(),
  sensitive: z.boolean().optional(),
  home: z.enum(["sealed", "leaky"]).optional(),
  travel: z.enum(["walk", "cycle", "metro", "bus", "two_wheeler", "car"]).optional(),
  ownedPurifier: z.enum(["none", "basic", "hepa"]).optional(),
});
export type PlanRequest = z.infer<typeof planRequest>;

export const draftSchema = z.strictObject({
  headline: z.string().trim().min(1).max(140),
  items: z
    .array(
      z.strictObject({
        candidateId: z.string().max(40),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        why: z.string().trim().min(1).max(240),
        knowledgeRefs: z.array(z.string().max(40)).max(2),
      }),
    )
    .max(8),
});
export type Draft = z.infer<typeof draftSchema>;
