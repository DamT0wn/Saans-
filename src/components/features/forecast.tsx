import { useId } from "react";
import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { categories } from "../../engine/naqi";
import type { AirSnapshot } from "../../services/schema";
import type { en } from "../../i18n/en";

export function localTime(time: string, zone: string, day = true) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: zone,
    ...(day ? { weekday: "short" } : {}),
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(time));
}

export function Forecast({ snapshot, t }: { snapshot: AirSnapshot; t: typeof en }) {
  const id = useId();
  const { hourly, location } = snapshot;
  const lowest = hourly.reduce((a, b) => (a.pm25 <= b.pm25 ? a : b));
  const highest = hourly.reduce((a, b) => (a.pm25 >= b.pm25 ? a : b));
  const x = scaleLinear([0, 47], [42, 576]);
  const y = scaleLinear([0, Math.max(25, highest.pm25)], [148, 18]).nice();
  const path = line<(typeof hourly)[number]>()
    .x((_, i) => x(i))
    .y((hour) => y(hour.pm25));
  const fmt = (time: string) => localTime(time, location.tz);
  return (
    <section className="forecast" aria-labelledby="forecast-heading">
      <h2 id="forecast-heading">{t.forecast}</h2>
      <p className="muted">{t.forecastSub}</p>
      <svg className="chart" viewBox="0 0 600 216" role="img" aria-labelledby={id + "-title"}>
        <title id={id + "-title"}>
          {`${t.forecastSub}. ${t.low} ${fmt(lowest.time)}. ${t.high} ${fmt(highest.time)}.`}
        </title>
        <defs>
          {categories.map((category, index) => (
            <pattern
              key={category}
              id={id + category}
              width={4 + index}
              height="6"
              patternUnits="userSpaceOnUse"
            >
              <path
                d={index % 2 ? "M0 0L6 6M0 6L6 0" : "M0 6L6 0"}
                stroke="currentColor"
                strokeWidth="1.5"
                className={`tone ${category}`}
              />
            </pattern>
          ))}
        </defs>
        {y.ticks(4).map((value) => (
          <g key={value}>
            <line x1="42" x2="576" y1={y(value)} y2={y(value)} className="gridline" />
            <text x="34" y={y(value)} dy=".3em" textAnchor="end">
              {value}
            </text>
          </g>
        ))}
        <path d={path(hourly) ?? undefined} className="trend" />
        {hourly.map((hour, i) => (
          <rect
            key={hour.time}
            x={x(i) - 4}
            y="158"
            width="10"
            height="12"
            fill={`url(#${id}${hour.naqi.category})`}
          />
        ))}
        {[0, 12, 24, 36, 47].map((index) => (
          <text
            key={index}
            x={x(index)}
            y="199"
            textAnchor={index === 47 ? "end" : index === 0 ? "start" : "middle"}
          >
            {fmt(hourly[index].time)}
          </text>
        ))}
      </svg>
      <div className="windows">
        <p>
          <span>{t.low}</span>
          <strong>
            {fmt(lowest.time)} · {lowest.pm25} µg/m³
          </strong>
        </p>
        <p>
          <span>{t.high}</span>
          <strong>
            {fmt(highest.time)} · {highest.pm25} µg/m³
          </strong>
        </p>
      </div>
      <details>
        <summary>{t.table}</summary>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t.time}</th>
                <th scope="col">PM2.5 (µg/m³)</th>
                <th scope="col">{t.index}</th>
              </tr>
            </thead>
            <tbody>
              {hourly.map((hour) => (
                <tr key={hour.time}>
                  <td>{fmt(hour.time)}</td>
                  <td>{hour.pm25}</td>
                  <td>
                    {hour.naqi.value} · {t.categories[hour.naqi.category]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
