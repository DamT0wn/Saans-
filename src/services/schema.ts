import { z } from "zod";
import { categories } from "../engine/naqi";

export const locationSchema = z.strictObject({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(100),
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  tz: z.literal("Asia/Kolkata"),
  region: z.enum(["NCR", "India"]),
});
export type Location = z.infer<typeof locationSchema>;

const index = z.object({
  value: z.number().int().min(0).max(500),
  category: z.enum(categories),
  driver: z.enum(["pm25", "pm10"]),
});
const reading = z.object({
  time: z.iso.datetime(),
  pm25: z.number().nonnegative(),
  pm10: z.number().nonnegative(),
  no2: z.number().nonnegative(),
  o3: z.number().nonnegative(),
  usAqi: z.number().nonnegative(),
  temperature: z.number(),
  humidity: z.number().min(0).max(100),
  wind: z.number().nonnegative(),
  naqi: index,
});
export const snapshotSchema = z.object({
  location: locationSchema,
  fetchedAt: z.iso.datetime(),
  source: z.enum(["live", "cached", "demo"]),
  current: reading,
  hourly: z.array(reading).length(48),
  grap: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.null()]),
});
export type AirSnapshot = z.infer<typeof snapshotSchema>;

export const coordinates = z.strictObject({
  lat: z
    .string()
    .regex(/^-?\d{1,2}(?:\.\d{1,8})?$/)
    .transform(Number)
    .pipe(z.number().min(-90).max(90)),
  lon: z
    .string()
    .regex(/^-?\d{1,3}(?:\.\d{1,8})?$/)
    .transform(Number)
    .pipe(z.number().min(-180).max(180)),
});
export function queryRecord(params: URLSearchParams) {
  return Object.fromEntries(
    [...params].map(([key, value]) => [key, params.getAll(key).length === 1 ? value : null]),
  );
}
