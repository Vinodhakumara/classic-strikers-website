"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-16">
      <p className="text-xs tracking-[0.22em] text-primary uppercase">Classic Strikers</p>
      <h1 className="mt-2 font-serif text-4xl">This page did not open.</h1>
      <p className="mt-4 font-serif text-lg">The book is still there. Try it once more.</p>
      <button
        type="button"
        onClick={() => reset()}
        className="mt-6 inline-flex h-10 items-center bg-primary px-4 text-sm font-medium tracking-wide text-primary-foreground"
      >
        Try again
      </button>
    </div>
  );
}
