import Link from "next/link";
import { assumptions } from "../../engine/assumptions";

const headings: Record<keyof typeof assumptions, string> = {
  breathing: "Resting breathing rate",
  infiltration: "Outdoor particles entering the home",
  purifier: "Purifier reduction",
  mask: "Travel mask reduction",
  tripExposure: "Travel exposure factor",
  tripSpeed: "Travel speed",
  activity: "Breathing multiplier",
  emissions: "Trip emissions factor",
};

export default function MethodPage() {
  return (
    <main className="frame main">
      <nav className="impact-nav">
        <Link href="/">Today</Link>
        <Link href="/impact">What-if simulator</Link>
      </nav>
      <h1>Methodology</h1>
      <section className="conditions">
        <h2>Particulate AQI</h2>
        <p>
          Saans rounds each rolling 24-hour particulate average and interpolates between CPCB
          breakpoints. It uses the larger PM2.5 or PM10 sub-index. The open-ended Severe band is
          extrapolated to 500 at 380 µg/m³ PM2.5 or 510 µg/m³ PM10, with values capped at 500.
        </p>
      </section>
      <section className="conditions">
        <h2>Exposure and emissions</h2>
        <p>
          Inhaled dose is the sum of outdoor PM2.5 × exposure factor × breathing rate × duration
          across each segment of the 24-hour forecast. At home, the exposure factor is infiltration
          × (1 − purifier reduction). During travel, it is the travel factor × (1 − mask reduction),
          and the activity multiplier increases the breathing rate.
        </p>
        <p>
          Trip duration equals distance ÷ average speed. Hours split between travel and home are
          weighted by time spent in each. The model assumes a single trip and assigns the remainder
          of the day to the home.
        </p>
        <p>
          Operational trip emissions equal distance × the per-passenger mode factor. Impact is
          baseline minus scenario. Percentage dose reduction divides that difference by baseline
          dose when baseline dose is positive.
        </p>
      </section>
      <section className="conditions">
        <h2>Assumption ranges</h2>
        <p>
          Estimates use the midpoint of each range. The ranges describe modelling assumptions and
          are not confidence intervals.
        </p>
        {Object.entries(assumptions).map(([group, values]) => (
          <section className="method-group" key={group}>
            <h3>{headings[group as keyof typeof assumptions]}</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Setting</th>
                    <th scope="col">Range</th>
                    <th scope="col">Basis</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(values).map(([name, entry]) => (
                    <tr key={name}>
                      <th scope="row">{name.replaceAll("_", " ")}</th>
                      <td>
                        {entry.min}–{entry.max} {entry.unit}
                      </td>
                      <td>
                        {entry.isAssumption ? "Assumption. " : ""}
                        {entry.source}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </section>
    </main>
  );
}
