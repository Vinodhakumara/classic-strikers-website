"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", background: "#f4efe6", color: "#1c1412", margin: 0 }}>
        <main style={{ maxWidth: "40rem", padding: "4rem 1.25rem" }}>
          <h1 style={{ fontWeight: 500, fontSize: "2rem" }}>The club page did not open.</h1>
          <p>Try again in a moment.</p>
          <button type="button" onClick={() => reset()} style={{ marginTop: "1rem", padding: "0.6rem 1rem" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
