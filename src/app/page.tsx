import { connection } from "next/server";
import { Today } from "../components/features/today";
import { delhi } from "../fixtures/air";
import { getAir } from "../services/airData";

export default async function Page() {
  await connection();
  const demo = process.env.DEMO_MODE === "true";
  const snapshot = await getAir(delhi, demo);
  return <Today initial={snapshot} lockedDemo={demo} />;
}
