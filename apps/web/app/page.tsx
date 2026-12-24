import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <h1>Hello World</h1>
      <p>
        <Link href="/room">Go to the Room</Link>
      </p>
    </main>
  );
}
