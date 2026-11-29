"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Baby,
  CircleAlert,
  CircleCheck,
  CloudSun,
  Droplets,
  Heart,
  MapPin,
  PersonStanding,
  RefreshCw,
  Thermometer,
  TriangleAlert,
  Wind,
} from "lucide-react";
import { categories } from "../../engine/naqi";
import { cities } from "../../fixtures/air";
import { en } from "../../i18n/en";
import { hi } from "../../i18n/hi";
import type { AirSnapshot, Location } from "../../services/schema";
import { Forecast, localTime } from "./forecast";

const icons = [CircleCheck, CloudSun, Wind, CircleAlert, TriangleAlert, TriangleAlert];
const household = [Baby, PersonStanding, Heart];

export function Today({ initial, lockedDemo }: { initial: AirSnapshot; lockedDemo: boolean }) {
  const [snapshot, setSnapshot] = useState(initial);
  const [demo, setDemo] = useState(lockedDemo);
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState<"failed" | "geoError" | null>(null);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Location[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [age, setAge] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const active = useRef<AbortController | null>(null);
  const t = language === "hi" ? hi : en;

  useEffect(() => {
    const online = () => setOffline(!navigator.onLine);
    online();
    window.addEventListener("online", online);
    window.addEventListener("offline", online);
    return () => {
      active.current?.abort();
      window.removeEventListener("online", online);
      window.removeEventListener("offline", online);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    const update = () =>
      setAge(Math.max(0, Math.floor((Date.now() - Date.parse(snapshot.fetchedAt)) / 60000)));
    update();
    const timer = window.setInterval(update, 60000);
    return () => window.clearInterval(timer);
  }, [snapshot.fetchedAt]);

  async function refresh(location: Location, useDemo: boolean) {
    active.current?.abort();
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setIssue(null);
    const params = new URLSearchParams({ demo: useDemo ? "1" : "0" });
    if (cities.some((city) => city.id === location.id)) params.set("city", location.id);
    else {
      params.set("lat", location.lat.toFixed(4));
      params.set("lon", location.lon.toFixed(4));
      params.set("name", location.name);
      params.set("region", location.region);
    }
    try {
      const result = await fetch(`/api/air?${params}`, { signal: controller.signal });
      if (!result.ok) throw new Error("Air refresh failed");
      const data: AirSnapshot = await result.json();
      if (!controller.signal.aborted) {
        setSnapshot(data);
        setDemo(useDemo);
      }
    } catch {
      if (!controller.signal.aborted) setIssue("failed");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function locate() {
    setIssue(null);
    if (!navigator.geolocation) {
      setIssue("geoError");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        dialog.current?.close();
        void refresh(
          {
            id: "nearby",
            name: t.nearby,
            lat: coords.latitude,
            lon: coords.longitude,
            region: "India",
            tz: "Asia/Kolkata",
          },
          demo,
        );
      },
      () => setIssue("geoError"),
      { timeout: 8000, maximumAge: 300000 },
    );
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearching(true);
    try {
      const res = await fetch(
        `/api/geocode?${new URLSearchParams({ q: query.trim(), demo: demo ? "1" : "0" })}`,
        { signal: AbortSignal.timeout(5000) },
      );
      setMatches(res.ok ? await res.json() : []);
    } catch {
      const term = query.trim().toLowerCase();
      setMatches(cities.filter((city) => city.name.toLowerCase().includes(term)));
    } finally {
      setSearching(false);
    }
  }

  const { current, location, source, grap } = snapshot;
  const { category, value } = current.naqi;
  const severity = categories.indexOf(category);
  const StatusIcon = icons[severity];

  return (
    <>
      <a className="skip" href="#main">
        {t.skip}
      </a>
      <header className="masthead">
        <div className="frame top">
          <Link href="/" className="wordmark" aria-label="Saans">
            <Wind aria-hidden="true" /> Saans
          </Link>
          <span className="tagline">{t.tagline}</span>
          <nav aria-label={t.today} className="top-nav">
            <Link href="/" aria-current="page">
              {t.today}
            </Link>
          </nav>
          <div className="top-controls">
            <Link
              prefetch={false}
              className="text-button"
              href={{
                pathname: "/ask",
                query: {
                  city: cities.some((city) => city.id === location.id) ? location.id : undefined,
                  demo: demo ? "1" : "0",
                  language,
                },
              }}
            >
              {language === "hi" ? "पूछें" : "Ask"}
            </Link>
            <Link className="text-button" prefetch={false} href="/onboarding">
              {language === "hi" ? "परिवार" : "Household"}
            </Link>
            <Link
              prefetch={false}
              className="text-button"
              href={{
                pathname: "/plan",
                query: {
                  city: cities.some((city) => city.id === location.id) ? location.id : undefined,
                  demo: demo ? "1" : "0",
                  language,
                },
              }}
            >
              {language === "hi" ? "योजना" : "Plan"}
            </Link>
            <Link
              prefetch={false}
              className="text-button"
              href={{
                pathname: "/impact",
                query: {
                  lat: location.lat.toFixed(4),
                  lon: location.lon.toFixed(4),
                  name: location.name,
                  region: location.region,
                  demo: source === "demo" ? "1" : "0",
                  ...(cities.some((city) => city.id === location.id) ? { city: location.id } : {}),
                },
              }}
            >
              {language === "hi" ? "प्रभाव" : "Impact"}
            </Link>
            <label className="demo-toggle">
              <input
                type="checkbox"
                checked={demo}
                disabled={lockedDemo || busy}
                onChange={(event) => void refresh(location, event.target.checked)}
              />
              {t.demo}
            </label>
            <button
              className="outline"
              type="button"
              onClick={() => setLanguage(language === "en" ? "hi" : "en")}
            >
              {language === "en" ? "हिन्दी" : "English"}
            </button>
          </div>
        </div>
      </header>
      <main className="frame main" id="main">
        <div className="intro">
          <div>
            <p className="eyebrow">
              <MapPin size={16} aria-hidden="true" /> {location.name} ·{" "}
              {localTime(current.time, location.tz)}
            </p>
            <h1>{t.title}</h1>
            <p className="muted">{t.subtitle}</p>
          </div>
          <button
            className="primary"
            type="button"
            onClick={() => {
              setIssue(null);
              dialog.current?.showModal();
            }}
          >
            {t.location} <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="provenance" role="status">
          <span>
            <i className={source === "demo" ? "sample-dot" : ""} aria-hidden="true" />
            {source === "demo" ? t.demoData : t.live}
          </span>
          <span>{source === "demo" ? t.sample : `${t.updated} · ${age}`}</span>
          <button
            className="text-button"
            disabled={busy}
            onClick={() => void refresh(location, demo)}
          >
            <RefreshCw size={16} aria-hidden="true" />
            {t.refresh}
          </button>
        </div>
        {(busy ||
          offline ||
          issue === "failed" ||
          source === "cached" ||
          (source !== "demo" && age >= 180)) && (
          <p className="notice" role="status">
            {busy
              ? t.updating
              : offline
                ? t.offline
                : issue === "failed"
                  ? t.failed
                  : source === "cached" && age >= 180
                    ? `${t.cached} ${t.old}`
                    : source === "cached"
                      ? t.cached
                      : t.old}
          </p>
        )}
        <div className="dashboard">
          <section className="estimate" aria-labelledby="estimate-heading">
            <h2 id="estimate-heading">{t.index}</h2>
            <p className="muted">{t.pmOnly}</p>
            <div className={`breath tone ${category}`}>
              <svg viewBox="0 0 260 175" aria-hidden="true">
                <path d="M33 103C9 70 47 28 97 22c50-7 110-13 136 27 27 43-12 89-69 100-60 12-103-1-131-46Z" />
                <path d="M45 102C23 73 58 37 103 32c49-6 98-11 119 23 21 34-13 74-61 83-49 10-93 0-116-36Z" />
                <path d="M60 100C48 75 70 51 108 44c44-8 87-6 102 21 15 28-12 55-51 63-45 10-82-2-99-28Z" />
              </svg>
              <div>
                <strong>{value}</strong>
                <span>
                  <StatusIcon size={18} aria-hidden="true" />
                  {t.categories[category]}
                </span>
              </div>
            </div>
            <p className="verdict">{t.verdict[severity]}</p>
            <dl className="pollutants">
              {[
                ["PM2.5", current.pm25, "µg/m³"],
                ["PM10", current.pm10, "µg/m³"],
                ["US AQI", current.usAqi, ""],
              ].map(([label, reading, unit]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {reading} <small>{unit}</small>
                  </dd>
                </div>
              ))}
            </dl>
          </section>
          <Forecast snapshot={snapshot} t={t} />
        </div>
        <section className="conditions" aria-labelledby="conditions-heading">
          <h2 id="conditions-heading">{t.conditions}</h2>
          <dl className="condition-list">
            {[
              [Thermometer, t.temperature, current.temperature, "°C"],
              [Droplets, t.humidity, current.humidity, "%"],
              [Wind, t.wind, current.wind, "km/h"],
            ].map(([Icon, label, reading, unit]) => {
              const WeatherIcon = Icon as typeof Thermometer;
              return (
                <div key={String(label)}>
                  <dt>
                    <WeatherIcon size={18} aria-hidden="true" />
                    {String(label)}
                  </dt>
                  <dd>
                    {String(reading)} {String(unit)}
                  </dd>
                </div>
              );
            })}
            <div>
              <dt>NO₂</dt>
              <dd>{current.no2} µg/m³</dd>
            </div>
            <div>
              <dt>O₃</dt>
              <dd>{current.o3} µg/m³</dd>
            </div>
          </dl>
        </section>
        <section className="guidance">
          <h2>{t.guidance}</h2>
          <div className="guidance-list">
            {[t.children, t.adults, t.seniors].map((label, index) => {
              const Icon = household[index];
              return (
                <article key={label}>
                  <Icon size={20} aria-hidden="true" />
                  <h3>{label}</h3>
                  <p>{(value >= (index === 1 ? 300 : 200) ? t.highGuidance : t.mild)[index]}</p>
                </article>
              );
            })}
          </div>
        </section>
        {grap && (
          <section className="grap">
            <h2>
              {t.stage} {grap}
            </h2>
            <p>
              {t.grap}{" "}
              <a href="https://caqm.nic.in/">
                CAQM <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </p>
          </section>
        )}
      </main>
      <footer className="frame footer">
        {source === "demo" ? (
          t.sample
        ) : (
          <a href="https://open-meteo.com/en/docs/air-quality-api">{t.source}</a>
        )}
      </footer>
      <dialog ref={dialog} aria-labelledby="location-heading">
        <div className="dialog-head">
          <h2 id="location-heading">{t.useCity}</h2>
          <button className="text-button" onClick={() => dialog.current?.close()}>
            {t.close}
          </button>
        </div>
        <form onSubmit={search}>
          <label htmlFor="city-search">{t.city}</label>
          <div className="search-row">
            <input
              id="city-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              minLength={2}
              maxLength={80}
              required
            />
            <button disabled={searching} className="outline">
              {t.search}
            </button>
          </div>
        </form>
        <div aria-live="polite">
          {searching ? t.updating : matches?.length === 0 ? t.foundNone : null}
        </div>
        <ul className="city-list">
          {(matches ?? cities).map((city) => (
            <li key={city.id}>
              <button
                className="text-button"
                onClick={() => {
                  dialog.current?.close();
                  void refresh(city, demo);
                }}
              >
                {city.name}
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <button className="outline" onClick={locate}>
          <MapPin size={17} aria-hidden="true" /> {t.locating}
        </button>
        {issue === "geoError" && <p role="status">{t.geoError}</p>}
      </dialog>
    </>
  );
}
