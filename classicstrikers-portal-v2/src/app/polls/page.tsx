import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { getSettings } from "@/lib/data";
import { getPolls, type Poll } from "@/lib/polls";

export const metadata = { title: "Fan polls" };

const notes: Record<string, string> = {
  thanks: "Thanks, your vote is in.",
  closed: "Voting on that poll has closed.",
  slow: "Too many votes from this connection. Try again in a while.",
  invalid: "That vote could not be counted.",
};

export default function PollsPage({ searchParams }: { searchParams: Promise<{ vote?: string }> }) {
  return (
    <Suspense fallback={<Opening label="Fan polls" />}>
      <PollsBody searchParams={searchParams} />
    </Suspense>
  );
}

async function PollsBody({ searchParams }: { searchParams: Promise<{ vote?: string }> }) {
  const [settings, polls, { vote }] = await Promise.all([getSettings(), getPolls(), searchParams]);
  return (
    <>
      <PageHero eyebrow={settings.seasonName} title="Fan polls" lede="Have your say. One vote per phone." />
      <Frame className="grid max-w-2xl gap-6 py-10">
        {vote && notes[vote] ? (
          <p role="status" className="border border-foreground/25 bg-card px-4 py-3 text-sm">
            {notes[vote]}
          </p>
        ) : null}
        {polls.length === 0 ? <p className="font-serif text-xl">No polls right now. Check back on match day.</p> : null}
        {polls.map((poll) => (
          <PollCard key={poll.id} poll={poll} />
        ))}
      </Frame>
    </>
  );
}

function PollCard({ poll }: { poll: Poll }) {
  const showResults = !poll.open || poll.mine !== null;
  return (
    <section id={`p-${poll.id}`} className="scroll-mt-24 border border-foreground/25 bg-card p-5">
      <h2 className="font-serif text-2xl leading-snug">{poll.question}</h2>
      {showResults ? (
        <ul className="mt-4 grid gap-3">
          {poll.options.map((option, index) => {
            const percent = poll.total ? Math.round((poll.votes[index] / poll.total) * 100) : 0;
            return (
              <li key={option}>
                <div className="flex justify-between gap-3 text-sm">
                  <span className={poll.mine === index ? "font-semibold" : ""}>
                    {option}
                    {poll.mine === index ? " (your vote)" : ""}
                  </span>
                  <span className="tabular-nums">{percent}%</span>
                </div>
                <div className="mt-1 h-2.5 bg-muted" role="img" aria-label={`${option}: ${percent} percent`}>
                  <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <form action="/api/poll" method="post" className="mt-4 grid gap-2">
          <input type="hidden" name="id" value={poll.id} />
          {poll.options.map((option, index) => (
            <button key={option} type="submit" name="choice" value={index} className="min-h-12 border-2 border-foreground bg-background px-4 text-left font-medium hover:bg-primary hover:text-primary-foreground">
              {option}
            </button>
          ))}
        </form>
      )}
      <p className="mt-3 text-xs text-muted-foreground">
        {poll.total} {poll.total === 1 ? "vote" : "votes"}
        {poll.open ? "" : " · voting closed"}
      </p>
    </section>
  );
}
