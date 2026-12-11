import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CaptainPanel } from "@/components/captain-panel";
import { Flash } from "@/components/flash";
import { Frame, Opening, PageHero } from "@/components/frame";
import { PlayerFields } from "@/components/player-fields";
import { Button } from "@/components/ui/button";
import { CspCard } from "@/components/csp-card";
import { getBoard, getCspStatementFor, getPlayerByToken, getSeries, getSettings } from "@/lib/data";
import { csp } from "@/lib/content";
import { tokenOk } from "@/lib/registration";

export const metadata = { title: "My entry", robots: { index: false } };

type Params = Promise<{ token: string }>;
type Search = Promise<Record<string, string | string[] | undefined>>;

export default function MyEntryPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  return (
    <Suspense fallback={<Opening label="My entry" />}>
      <Body params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Body({ params, searchParams }: { params: Params; searchParams: Search }) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  if (!tokenOk(token)) notFound();
  const player = await getPlayerByToken(token);
  if (!player) notFound();
  const [series, statement] = await Promise.all([getSeries(player.tournamentId), getCspStatementFor(player.id)]);
  const captainView = player.isCaptain && player.status !== "withdrawn" ? await Promise.all([getBoard(player.tournamentId), getSettings(player.tournamentId)]) : null;
  const notice = typeof query.notice === "string" ? query.notice : undefined;
  const group = series.sides.find((side) => side.id === player.teamId)?.name;
  const withdrawn = player.status === "withdrawn";
  const sold = player.status === "sold";

  return (
    <>
      <PageHero eyebrow="My entry" title={player.fullName} lede="Change your details or photo, or withdraw from the tournament." />
      <Frame className="grid max-w-4xl gap-6 py-10">
        {notice === "withdrawn" && withdrawn ? null : <Flash code={notice} />}
        {captainView ? <CaptainPanel board={captainView[0]} settings={captainView[1]} teamId={player.teamId} /> : null}
        <CspCard balance={statement.balance} statement={statement} />
        {sold ? (
          <p className="border border-primary/40 bg-primary/5 p-4 font-serif text-lg">
            You are placed in {group ?? "a group"}
            {player.auctionPrice != null ? ` at ${csp(player.auctionPrice)}` : ""}. To withdraw now, ask the club organisers.
          </p>
        ) : null}
        {player.status === "waitlist" ? (
          <p className="border border-foreground/20 bg-card p-4 font-serif text-lg">
            You are on the waiting list. The organisers move players up as places open, and your entry stays safe until then.
          </p>
        ) : null}
        {player.photoHidden ? (
          <p className="border border-destructive/40 bg-destructive/10 p-4 text-sm">
            The organisers have hidden your photo from the public pages. Upload a new, clear, front-facing photo below and tell the organisers.
          </p>
        ) : null}
        {withdrawn ? (
          <form action={`/api/me/${token}`} method="post" className="grid gap-3 border border-foreground/20 bg-card p-5">
            <input type="hidden" name="intent" value="rejoin" />
            <p className="font-serif text-xl">You have withdrawn.</p>
            <p className="text-sm text-muted-foreground">You are not on the player list. You can rejoin while registration is open.</p>
            <Button type="submit" className="h-11 w-fit">
              Rejoin the list
            </Button>
          </form>
        ) : null}
        <section className="border border-foreground bg-card">
          <header className="bg-primary px-5 py-3 text-sm tracking-[0.18em] text-primary-foreground uppercase">Your details</header>
          <form action={`/api/me/${token}`} method="post" encType="multipart/form-data" className="grid gap-8 p-5 sm:p-8">
            <input type="hidden" name="intent" value="edit" />
            <PlayerFields prefix="me" player={player} />
            <Button type="submit" className="h-12 w-full text-base shadow-lg max-sm:sticky max-sm:bottom-3 max-sm:z-10 sm:w-fit sm:px-8 sm:shadow-none">
              Save my changes
            </Button>
          </form>
        </section>
        {!withdrawn && !sold ? (
          <form action={`/api/me/${token}`} method="post" className="grid gap-3 border border-foreground/20 bg-card p-5">
            <input type="hidden" name="intent" value="withdraw" />
            <p className="font-serif text-xl">Withdraw from the tournament</p>
            <p className="text-sm text-muted-foreground">You will be removed from the player list and the auction pool.</p>
            <label className="flex min-h-11 items-start gap-3 text-base sm:text-sm">
              <input type="checkbox" name="confirm" required className="mt-0.5 size-5 shrink-0 accent-primary" />
              <span>Yes, I want to withdraw.</span>
            </label>
            <Button type="submit" variant="outline" className="h-11 w-fit">
              Withdraw
            </Button>
          </form>
        ) : null}
      </Frame>
    </>
  );
}
