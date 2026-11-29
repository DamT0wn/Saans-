import { connection } from "next/server";
import Link from "next/link";
import { Ledger } from "../../components/features/ledger";
import { Simulator } from "../../components/features/simulator";
import { cities, delhi } from "../../fixtures/air";
import { coordinates, locationSchema } from "../../services/schema";
import { getAir } from "../../services/airData";

export default async function ImpactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const query = await searchParams;
  const point = coordinates.safeParse({ lat: query.lat, lon: query.lon });
  const selected = point.success
    ? locationSchema.safeParse({
        ...point.data,
        name: query.name,
        region: query.region,
        tz: "Asia/Kolkata",
        id: "selected",
      })
    : null;
  const location =
    cities.find((city) => city.id === query.city) ?? (selected?.success ? selected.data : delhi);
  const air = await getAir(location, query.demo === "1");
  return (
    <main className="frame main">
      <nav className="impact-nav">
        <Link href="/">Today</Link>
        <Link href="/plan">Plan</Link>
        <Link href="/method">Methodology</Link>
      </nav>
      <h1>What-if simulator</h1>
      <p className="muted">
        {air.location.name} Â·{" "}
        {air.source === "demo"
          ? "Demo data"
          : air.source === "cached"
            ? "Cached model forecast"
            : "Model forecast"}{" "}
        Â· Next 24 hours
      </p>
      <Simulator hourly={air.hourly} zone={air.location.tz} />
      <Ledger />
    </main>
  );
}
