import { describe, expect, it } from "vitest";
import { grapStage } from "../../src/engine/grap";
import { rollingNaqi, subIndex } from "../../src/engine/naqi";

const indices = [0, 50, 51, 100, 101, 200, 201, 300, 301, 400, 401, 500];

describe("particulate AQI boundaries", () => {
  it("maps all PM2.5 endpoints", () => {
    const ends = [0, 30, 31, 60, 61, 90, 91, 120, 121, 250, 251, 380];
    expect(ends.map((value) => subIndex("pm25", value))).toEqual(indices);
    expect(subIndex("pm25", 1000)).toBe(500);
  });
  it("maps all PM10 endpoints", () => {
    const ends = [0, 50, 51, 100, 101, 250, 251, 350, 351, 430, 431, 510];
    expect(ends.map((value) => subIndex("pm10", value))).toEqual(indices);
    expect(subIndex("pm10", 1000)).toBe(500);
  });
  it("uses only the current and previous 23 hours and chooses the higher sub-index", () => {
    const rows = [
      { pm25: 999, pm10: 999 },
      ...Array.from({ length: 24 }, () => ({ pm25: 30, pm10: 100 })),
      { pm25: 999, pm10: 999 },
    ];
    expect(rollingNaqi(rows, 24)).toEqual({ value: 100, category: "satisfactory", driver: "pm10" });
    expect(() => rollingNaqi(rows, 22)).toThrow(RangeError);
    expect(() => subIndex("pm25", -1)).toThrow(RangeError);
  });
});

it("uses the NCR GRAP threshold boundaries only in NCR", () => {
  expect([200, 201, 300, 301, 400, 401, 450, 451].map((value) => grapStage(value, true))).toEqual([
    null,
    1,
    1,
    2,
    2,
    3,
    3,
    4,
  ]);
  expect(grapStage(500, false)).toBeNull();
});
