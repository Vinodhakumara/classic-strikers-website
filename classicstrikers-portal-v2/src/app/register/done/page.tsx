import { CheckCircle2 } from "lucide-react";
import { Suspense } from "react";
import { ClubLink, Frame, Opening, PageHero } from "@/components/frame";
import { CopyLink, FullLink, WhatsAppShare } from "@/components/share";
import { getPlayerByToken } from "@/lib/data";
import { tokenOk } from "@/lib/registration";

export const metadata = { title: "You are registered", robots: { index: false } };

type Params = Promise<Record<string, string | string[] | undefined>>;

export default function DonePage({ searchParams }: { searchParams: Params }) {
  return (
    <Suspense fallback={<Opening label="Registered" />}>
      <DoneBody searchParams={searchParams} />
    </Suspense>
  );
}

async function DoneBody({ searchParams }: { searchParams: Params }) {
  const params = await searchParams;
  const token = typeof params.t === "string" && tokenOk(params.t) ? params.t : "";
  const player = token ? await getPlayerByToken(token) : null;
  if (!player) {
    return (
      <>
        <PageHero eyebrow="Registration" title="Registration" />
        <Frame className="py-10">
          <p className="font-serif text-xl">This link is not valid. Open the registered players list to see the club.</p>
          <div className="mt-6">
            <ClubLink href="/players">Registered players</ClubLink>
          </div>
        </Frame>
      </>
    );
  }
  const manage = `/me/${token}`;
  return (
    <>
      <PageHero eyebrow="Registration" title={`${player.status === "waitlist" ? "You are on the waiting list" : "You are registered"}, ${player.fullName.split(" ")[0]}`} lede={player.status === "waitlist" ? "The list is full for now. The organisers move players up as places open, and your entry is saved." : "The organisers have your details and you are on the player list."} />
      <Frame className="grid max-w-3xl gap-6 py-10">
        <div role="status" className="flex items-start gap-3 border border-primary/40 bg-primary/5 p-5">
          <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
          <div className="grid gap-3">
            <p className="font-serif text-xl">Save your personal link</p>
            <p className="text-sm text-muted-foreground">
              It is the only way to change your details, replace your photo or withdraw. Anyone with the link can edit your entry, so keep it to yourself.
            </p>
            <p className="break-all border border-foreground/15 bg-card px-3 py-2 font-mono text-sm">
              <FullLink path={manage} />
            </p>
            <div className="flex flex-wrap gap-2">
              <CopyLink path={manage} label="Copy my link" />
              <ClubLink href={manage} tone="ghost">
                Open my entry
              </ClubLink>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <ClubLink href="/register">Register another player</ClubLink>
          <ClubLink href="/players" tone="ghost">
            See registered players
          </ClubLink>
          <WhatsAppShare path="/register" text="Register for the Classic Strikers tournament:" label="Invite a friend on WhatsApp" />
        </div>
      </Frame>
    </>
  );
}
