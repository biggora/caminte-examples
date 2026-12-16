'use client';

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <main className="empty-state">
      <h1>A little interruption.</h1>
      <p>The notebook could not load. Check the server and try again.</p>
      <button onClick={retry}>Try again</button>
    </main>
  );
}
