import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 480, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Rouge</h1>
      <p>Personal colour-science application.</p>
      <ul>
        <li>
          <Link href="/upload">Upload a photo</Link>
        </li>
        <li>
          <Link href="/products">Products &amp; ratings</Link>
        </li>
        <li>
          <Link href="/analysis">Pattern analysis</Link>
        </li>
        <li>
          <Link href="/analysis/models">Prediction models</Link>
        </li>
      </ul>
    </main>
  );
}
