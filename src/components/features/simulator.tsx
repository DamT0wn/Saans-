"use client";
import { useState } from "react";
import { assumptions } from "../../engine/assumptions";
import { baseline, exposureImpact, type Scenario } from "../../engine/exposure";
import { emissionsImpact } from "../../engine/emissions";
import { localTime } from "./forecast";

const labels = {
  none: "None",
  cloth: "Cloth mask",
  respirator: "Well-fitting respirator",
  basic: "Basic",
  hepa: "HEPA",
  walk: "Walk",
  cycle: "Cycle",
  metro: "Metro",
  bus: "Bus",
  two_wheeler: "Two-wheeler",
  car: "Car",
  carpool: "Carpool",
};
const fields = [
  { key: "mask", names: Object.keys(assumptions.mask), label: "Travel mask" },
  { key: "purifier", names: Object.keys(assumptions.purifier), label: "Purifier" },
  { key: "mode", names: Object.keys(assumptions.tripSpeed), label: "Commute mode" },
] as const;

export function Simulator({
  hourly,
  zone,
}: {
  hourly: readonly { pm25: number; time: string }[];
  zone: string;
}) {
  const [scenario, setScenario] = useState<Scenario>(baseline);
  const exposure = exposureImpact(hourly, baseline, scenario);
  const emissions = emissionsImpact(baseline, scenario);
  const result = [
    ["Inhaled PM2.5", exposure.beforeUg, exposure.afterUg, exposure.doseDeltaUg, "µg", 1],
    ["Trip emissions", emissions.beforeKg, emissions.afterKg, emissions.co2eKg, "kg CO₂e", 2],
  ] as const;
  return (
    <>
      <p className="sim-caption">
        Compare an illustrative adult’s 8 km car trip at {localTime(hourly[0].time, zone)} with a
        different routine.
      </p>
      <div className="sim-controls">
        {fields.map(({ key, names, label }) => (
          <label key={key}>
            {label}
            <select
              value={scenario[key]}
              onChange={(event) => {
                const value = event.target.value;
                if (names.includes(value)) setScenario((current) => ({ ...current, [key]: value }));
              }}
            >
              {names.map((name) => (
                <option key={name} value={name}>
                  {labels[name as keyof typeof labels]}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Departure · {localTime(hourly[scenario.departure].time, zone)}
          <input
            type="range"
            min={0}
            max={20}
            step={1}
            value={scenario.departure}
            aria-valuetext={localTime(hourly[scenario.departure].time, zone)}
            onChange={(event) =>
              setScenario((current) => ({ ...current, departure: Number(event.target.value) }))
            }
          />
        </label>
      </div>
      <section className="conditions" aria-labelledby="sim-results">
        <h2 id="sim-results">Estimated impact</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Metric</th>
                <th scope="col">Baseline</th>
                <th scope="col">Scenario</th>
                <th scope="col">Change</th>
              </tr>
            </thead>
            <tbody>
              {result.map(([label, before, after, delta, unit, digits]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>
                    {before.toFixed(digits)} {unit}
                  </td>
                  <td>
                    {after.toFixed(digits)} {unit}
                  </td>
                  <td>
                    {Math.abs(delta).toFixed(digits)} {unit}{" "}
                    {Number(delta.toFixed(digits)) === 0 ? "change" : delta > 0 ? "less" : "more"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted sim-caption">
          These estimates use the midpoints of the ranges in Methodology. Trip and indoor conditions
          can vary.
        </p>
      </section>
    </>
  );
}
