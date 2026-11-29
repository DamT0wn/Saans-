import Link from "next/link";
import { Onboarding } from "../../components/features/onboarding";

export default function ProfilePage() {
  return (
    <main className="frame main">
      <nav className="impact-nav" aria-label="Main navigation">
        <Link href="/">Today</Link>
        <Link href="/plan">Plan</Link>
      </nav>
      <Onboarding />
    </main>
  );
}
