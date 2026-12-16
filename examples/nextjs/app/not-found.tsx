import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="empty-state">
      <h1>That page isn’t here.</h1>
      <p>The project or filter may have changed.</p>
      <Link href="/">Back to the notebook</Link>
    </main>
  );
}
