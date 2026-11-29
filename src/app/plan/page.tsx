import Link from "next/link";
import { PlanView } from "../../components/features/plan";
import { planRequest } from "../../ai/schemas";

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const input = planRequest.safeParse({
    city: query.city,
    demo: query.demo === "1",
    language: query.language,
  });
  const initial = input.success ? input.data : planRequest.parse({});
  return (
    <main className="frame main">
      <nav className="impact-nav" aria-label="Main navigation">
        <Link href="/">Today</Link>
        <Link href="/impact">Impact</Link>
        <Link href="/method">Methodology</Link>
      </nav>
      <PlanView initial={initial} />
    </main>
  );
}
