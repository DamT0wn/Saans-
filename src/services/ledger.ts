import { z } from "zod";

const entries = z
  .array(
    z.object({
      date: z.iso.date(),
      candidateId: z.string(),
      title: z.string(),
      doseAvoidedUg: z.number(),
      co2eKg: z.number(),
    }),
  )
  .max(400);
export type LedgerEntry = z.infer<typeof entries>[number];
export const ledgerKey = "saans:ledger:v1";

export function readLedger(): LedgerEntry[] {
  try {
    return entries.parse(JSON.parse(localStorage.getItem(ledgerKey) ?? "[]"));
  } catch {
    return [];
  }
}

export function localDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"]
    .map((key) => parts.find(({ type }) => type === key)?.value)
    .join("-");
}

export function summarizeLedger(rows: LedgerEntry[], date: string) {
  const from = new Date(Date.parse(date) - 6 * 86_400_000).toISOString().slice(0, 10);
  const total = (selected: LedgerEntry[]) =>
    selected.reduce(
      (sum, item) => ({
        dose: sum.dose + item.doseAvoidedUg,
        emissions: sum.emissions + item.co2eKg,
      }),
      { dose: 0, emissions: 0 },
    );
  return {
    day: total(rows.filter((row) => row.date === date)),
    week: total(rows.filter((row) => row.date >= from && row.date <= date)),
  };
}
