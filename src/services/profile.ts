import { z } from "zod";

export const profileKey = "saans:profile:v1";
export const profileSchema = z.strictObject({
  age: z.enum(["child", "adult", "senior"]),
  sensitive: z.boolean(),
  purifier: z.enum(["none", "basic", "hepa"]),
  home: z.enum(["sealed", "leaky"]),
  travel: z.enum(["walk", "cycle", "metro", "bus", "two_wheeler", "car"]),
  zeroBudget: z.boolean(),
});
export type Profile = z.infer<typeof profileSchema>;
export const defaultProfile: Profile = {
  age: "adult",
  sensitive: false,
  purifier: "none",
  home: "leaky",
  travel: "car",
  zeroBudget: false,
};
export function readProfile() {
  try {
    return profileSchema.parse(JSON.parse(localStorage.getItem(profileKey) ?? "null"));
  } catch {
    return null;
  }
}
