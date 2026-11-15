import Link from "next/link";

// One-line placeholder until Phase 4L ports the approved landing page (docs/07).
export default function Home() {
  return (
    <main className="p-6">
      <p lang="en">
        SpeakYield — <Link href="/app" className="underline">open the farmer app</Link>
      </p>
    </main>
  );
}
