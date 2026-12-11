import { Button } from "@/components/ui/button";
import type { Poll } from "@/lib/polls";

export function PollsTab({ polls }: { polls: Poll[] }) {
  return (
    <div className="grid gap-6">
      <form action="/api/desk/polls" method="post" className="grid gap-3 border border-foreground/15 bg-card p-4">
        <h2 className="font-serif text-2xl">Ask the fans something</h2>
        <input type="hidden" name="intent" value="create" />
        <label className="grid gap-1.5 text-sm">
          Question
          <input name="question" required minLength={5} maxLength={160} placeholder="Who will win on Sunday?" className="h-11 border border-foreground/30 bg-background px-3" />
        </label>
        <label className="grid gap-1.5 text-sm">
          Options, one per line (2 to 6)
          <textarea name="options" required rows={4} placeholder={"Group A\nGroup B"} className="border border-foreground/30 bg-background px-3 py-2" />
        </label>
        <Button type="submit" className="h-10 w-fit">
          Publish poll
        </Button>
        <p className="text-xs text-muted-foreground">Polls show on the Fan polls page. One vote per phone; it is a bit of fun, not an election.</p>
      </form>
      {polls.length === 0 ? <p className="text-sm text-muted-foreground">No polls yet.</p> : null}
      {polls.map((poll) => (
        <section key={poll.id} className="grid gap-3 border border-foreground/15 bg-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="font-serif text-xl">{poll.question}</h3>
            <span className="text-xs tracking-[0.12em] uppercase">{poll.open ? "Open" : "Closed"} · {poll.total} votes</span>
          </div>
          <ul className="grid gap-1 text-sm">
            {poll.options.map((option, index) => (
              <li key={option} className="flex justify-between gap-3">
                <span>{option}</span>
                <span className="tabular-nums">{poll.votes[index]}</span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <form action="/api/desk/polls" method="post">
              <input type="hidden" name="intent" value="toggle" />
              <input type="hidden" name="id" value={poll.id} />
              <Button type="submit" variant="outline" className="h-10 bg-card">
                {poll.open ? "Close voting" : "Reopen voting"}
              </Button>
            </form>
            <form action="/api/desk/polls" method="post">
              <input type="hidden" name="intent" value="remove" />
              <input type="hidden" name="id" value={poll.id} />
              <Button type="submit" variant="outline" className="h-10 border-destructive/50 bg-card text-destructive">
                Delete
              </Button>
            </form>
          </div>
        </section>
      ))}
    </div>
  );
}
