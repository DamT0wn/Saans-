import Link from "next/link";
import { Ask } from "../../components/features/ask";
import { planRequest } from "../../ai/schemas";

export default async function AskPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const initial = planRequest.safeParse({
    city: query.city,
    language: query.language,
    demo: query.demo === "1",
  });
  return (
    <main className="frame main">
      <nav className="impact-nav" aria-label="Main navigation">
        <Link href="/">Today</Link>
        <Link href="/plan">Plan</Link>
        <Link href="/impact">Impact</Link>
      </nav>
      <Ask initial={initial.success ? initial.data : planRequest.parse({})} />
    </main>
  );
}
