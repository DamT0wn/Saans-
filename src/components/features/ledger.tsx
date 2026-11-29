"use client";
import { useEffect, useState } from "react";
import {
  ledgerKey,
  localDate,
  readLedger,
  summarizeLedger,
  type LedgerEntry,
} from "../../services/ledger";

export function Ledger() {
  const [state, setState] = useState<{ date: string; rows: LedgerEntry[] } | null>(null);
  useEffect(() => {
    const sync = () => setState({ date: localDate(), rows: readLedger() });
    sync();
    const listener = (event: StorageEvent) => {
      if (event.key === ledgerKey) sync();
    };
    window.addEventListener("storage", listener);
    return () => window.removeEventListener("storage", listener);
  }, []);
  const totals = state && summarizeLedger(state.rows, state.date);
  return (
    <section className="conditions" aria-labelledby="ledger-heading">
      <h2 id="ledger-heading">Impact ledger</h2>
      <p>One recorded scenario per day keeps overlapping estimates from being added together.</p>
      {totals && state.rows.length > 0 ? (
        <dl className="condition-list">
          <div>
            <dt>Today</dt>
            <dd>
              {totals.day.dose.toFixed(1)} µg PM2.5 · {totals.day.emissions.toFixed(2)} kg CO₂e
            </dd>
          </div>
          <div>
            <dt>Last 7 days</dt>
            <dd>
              {totals.week.dose.toFixed(1)} µg PM2.5 · {totals.week.emissions.toFixed(2)} kg CO₂e
            </dd>
          </div>
        </dl>
      ) : (
        <p className="muted">
          {state ? "No completed actions recorded on this device." : "Loading your local ledger…"}
        </p>
      )}
      {state && state.rows.length > 0 && (
        <ul>
          {state.rows.slice(0, 7).map((item) => (
            <li key={item.date}>
              {item.date} · {item.title}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
