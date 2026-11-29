"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Plan } from "../../ai/plan";
import type { PlanRequest } from "../../ai/schemas";
import { readProfile } from "../../services/profile";
import { families } from "../../engine/candidates";
import { ledgerKey, localDate, readLedger } from "../../services/ledger";

const text = {
  en: {
    title: "Daily plan",
    city: "City",
    language: "Language",
    generate: "Generate plan",
    loading: "Preparing your plan…",
    failed: "The plan could not be loaded. Try again.",
    mode: {
      ai: "AI-assisted wording",
      fallback: "Simple mode · deterministic plan",
      demo: "Demo data · deterministic plan",
    },
    constraints: {
      noCar: "No car",
      zeroBudget: "Zero budget",
      noPurifier: "No purifier",
      senior: "Older adult at home",
    },
    families: {
      routine: "Low-emission routines",
      indoor: "Indoor air hacks",
      alternative: "Sustainable alternatives",
    },
    done: "Mark done",
    recorded: "Recorded",
    replace: "Record instead",
    how: "How computed",
    effort: "Effort",
    cost: ["No extra cost", "Cost may apply"],
    empty: "No modelled improvement matches these settings.",
    note: "Compare actions individually. The ledger keeps one estimate for each day.",
  },
  hi: {
    title: "दैनिक योजना",
    city: "शहर",
    language: "भाषा",
    generate: "योजना बनाएँ",
    loading: "योजना बन रही है…",
    failed: "योजना नहीं मिली। फिर कोशिश करें।",
    mode: {
      ai: "AI की मदद से लिखा गया",
      fallback: "सरल मोड · नियम आधारित योजना",
      demo: "डेमो डेटा · नियम आधारित योजना",
    },
    constraints: {
      noCar: "कार नहीं",
      zeroBudget: "बिना खर्च",
      noPurifier: "प्यूरिफायर नहीं",
      senior: "घर में बुज़ुर्ग",
    },
    families: {
      routine: "कम उत्सर्जन वाली दिनचर्या",
      indoor: "घर की हवा के उपाय",
      alternative: "टिकाऊ विकल्प",
    },
    done: "पूरा चिह्नित करें",
    recorded: "दर्ज है",
    replace: "इसकी जगह दर्ज करें",
    how: "गणना कैसे हुई",
    effort: "प्रयास",
    cost: ["अतिरिक्त खर्च नहीं", "खर्च हो सकता है"],
    empty: "इन सेटिंग्स से मेल खाता कोई अनुमानित सुधार नहीं मिला।",
    note: "हर विकल्प की अलग तुलना करें। हर दिन का एक अनुमान दर्ज होता है।",
  },
};
const hindiTitles: Record<string, string> = {
  "shift-trip": "यात्रा का समय बदलें",
  "combine-errands": "कामों को एक ही यात्रा में करें",
  "filter-home": "घर का प्यूरिफायर चलाएँ",
  "close-windows": "खिड़कियों से बाहरी कणों का प्रवेश घटाएँ",
  metro: "मेट्रो लें",
  bus: "बस लें",
  carpool: "कार साझा करें",
  cycle: "छोटी यात्रा के लिए साइकिल लें",
};
const cityNames = { delhi: "New Delhi", noida: "Noida", mumbai: "Mumbai", bengaluru: "Bengaluru" };
const constraintKeys = ["noCar", "zeroBudget", "noPurifier", "senior"] as const;

export function PlanView({ initial }: { initial: PlanRequest }) {
  const [input, setInput] = useState(initial);
  const [result, setResult] = useState<{ plan: Plan; language: PlanRequest["language"] } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [recorded, setRecorded] = useState<string>();
  const [storageError, setStorageError] = useState(false);
  const t = text[input.language];
  const output = text[result?.language ?? input.language];

  useEffect(() => {
    const sync = () =>
      setRecorded(readLedger().find((entry) => entry.date === localDate())?.candidateId);
    const profile = readProfile();
    if (profile) {
      const apply = () =>
        setInput((settings) => ({
          ...settings,
          age: profile.age,
          sensitive: profile.sensitive,
          home: profile.home,
          travel: profile.travel,
          ownedPurifier: profile.purifier,
          noPurifier: profile.purifier === "none",
          senior: profile.age === "senior",
          zeroBudget: profile.zeroBudget,
        }));
      apply();
    }
    sync();
    const listener = (event: StorageEvent) => {
      if (event.key === ledgerKey) sync();
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, []);

  function updateInput(settings: PlanRequest) {
    setInput(settings);
    setResult(null);
    setError(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(false);
    try {
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(13000),
      });
      if (!response.ok) throw new Error("Plan unavailable");
      setResult({ plan: await response.json(), language: input.language });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  function mark(item: Plan["items"][number], title: string) {
    const date = localDate();
    try {
      const rows = readLedger().filter((row) => row.date !== date);
      localStorage.setItem(
        ledgerKey,
        JSON.stringify([
          {
            date,
            candidateId: item.candidateId,
            title,
            doseAvoidedUg: item.impact.doseDeltaUg,
            co2eKg: item.impact.co2eKg,
          },
          ...rows.slice(0, 399),
        ]),
      );
      setRecorded(item.candidateId);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  return (
    <div lang={input.language}>
      <h1>{t.title}</h1>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <div className="sim-controls">
            <label>
              {t.city}
              <select
                value={input.city}
                onChange={(event) =>
                  updateInput({ ...input, city: event.target.value as PlanRequest["city"] })
                }
              >
                {Object.entries(cityNames).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t.language}
              <select
                value={input.language}
                onChange={(event) =>
                  updateInput({ ...input, language: event.target.value === "hi" ? "hi" : "en" })
                }
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </label>
          </div>
          <div className="plan-options">
            {constraintKeys.map((key) => (
              <label key={key} className="demo-toggle">
                <input
                  type="checkbox"
                  checked={input[key]}
                  onChange={(event) => updateInput({ ...input, [key]: event.target.checked })}
                />
                {t.constraints[key]}
              </label>
            ))}
          </div>
          <button className="primary">{t.generate}</button>
        </fieldset>
      </form>
      <p role="status">{busy ? t.loading : error ? t.failed : ""}</p>
      {storageError && (
        <p role="alert">
          {input.language === "hi"
            ? "इस डिवाइस पर दर्ज नहीं हुआ।"
            : "This device could not save the action."}
        </p>
      )}
      {result && (
        <section className="conditions" lang={result.language}>
          <h2>{result.plan.headline}</h2>
          <p className="muted">{output.mode[result.plan.mode]}</p>
          {result.plan.snapshotSource === "demo" && result.plan.mode !== "demo" && (
            <p className="muted">
              {result.language === "hi"
                ? "पूर्वानुमान के लिए उदाहरण डेटा इस्तेमाल हुआ।"
                : "This plan uses demo forecast data."}
            </p>
          )}
          {result.plan.snapshotSource === "cached" && (
            <p className="muted">
              {result.language === "hi"
                ? "यह योजना सहेजे हुए पूर्वानुमान पर आधारित है।"
                : "This plan uses the last cached forecast."}
            </p>
          )}
          <p>{output.note}</p>
          {result.plan.unavailable && <p>{output.empty}</p>}
          {families.map((family) => {
            const items = result.plan.items.filter((item) => item.family === family);
            return (
              items.length > 0 && (
                <section key={family} className="method-group">
                  <h3>{output.families[family]}</h3>
                  <ul>
                    {items.map((item) => {
                      const title =
                        result.language === "hi" ? hindiTitles[item.candidateId] : item.title;
                      return (
                        <li key={item.candidateId} className="plan-item">
                          <p className="muted">
                            {item.startTime} · {output.effort} {item.effort} ·{" "}
                            {output.cost[item.costTier]}
                          </p>
                          <h4>{title}</h4>
                          <p>{item.why}</p>
                          <p>
                            PM2.5 {item.impact.beforeUg.toFixed(1)} →{" "}
                            {item.impact.afterUg.toFixed(1)} µg · CO₂e{" "}
                            {item.impact.beforeKg.toFixed(2)} → {item.impact.afterKg.toFixed(2)} kg
                          </p>
                          <Link className="text-button" href="/method">
                            {output.how}
                          </Link>
                          <button
                            className="outline"
                            disabled={recorded === item.candidateId}
                            onClick={() => mark(item, title)}
                          >
                            {recorded === item.candidateId
                              ? output.recorded
                              : recorded
                                ? output.replace
                                : output.done}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )
            );
          })}
        </section>
      )}
    </div>
  );
}
