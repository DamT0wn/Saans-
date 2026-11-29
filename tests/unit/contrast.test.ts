import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

function luminance(hex: string) {
  const channels = (
    hex.length === 3 ? [...hex].map((digit) => digit.repeat(2)) : (hex.match(/.{2}/g) ?? [])
  ).map((channel) => {
    const value = Number.parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

it("keeps text and AQI colors readable on both light and dark surfaces", () => {
  const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");
  const themes = [...css.matchAll(/:root\s*\{([^}]+)\}/g)];
  expect(themes).toHaveLength(2);
  for (const [, theme] of themes) {
    const colors = Object.fromEntries(
      [...theme.matchAll(/--([\w-]+):\s*#([\da-f]{6}|[\da-f]{3})\b/gi)].map(([, token, hex]) => [
        token,
        luminance(hex),
      ]),
    );
    const contrast = (a: string, b: string) =>
      (Math.max(colors[a], colors[b]) + 0.05) / (Math.min(colors[a], colors[b]) + 0.05);
    for (const background of ["paper", "raised"]) {
      for (const text of [
        "ink",
        "muted",
        "forest",
        "good",
        "satisfactory",
        "moderate",
        "poor",
        "very-poor",
        "severe",
      ]) {
        expect(contrast(background, text), `${background} and ${text}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrast("forest", "button-ink")).toBeGreaterThanOrEqual(4.5);
  }
});
