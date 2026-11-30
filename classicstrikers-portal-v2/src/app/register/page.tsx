import { CheckCircle2, Gavel, IndianRupee, Shirt } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Flash } from "@/components/flash";
import { Frame, Opening, PageHero } from "@/components/frame";
import { PlayerSections, Section } from "@/components/player-fields";
import { Stepper } from "@/components/stepper";
import { Prose } from "@/components/prose";
import { RuleList } from "@/components/rules";
import { Button } from "@/components/ui/button";
import { rs } from "@/lib/content";
import { block, getBlocks, getSettings } from "@/lib/data";

export const metadata = { title: "Register" };

type Params = Promise<Record<string, string | string[] | undefined>>;

export default function RegisterPage({ searchParams }: { searchParams: Params }) {
  return (
    <Suspense fallback={<Opening label="Register" />}>
      <RegisterBody searchParams={searchParams} />
    </Suspense>
  );
}

async function RegisterBody({ searchParams }: { searchParams: Params }) {
  const [settings, blocks, params] = await Promise.all([getSettings(), getBlocks(), searchParams]);
  const note = block(blocks, "register_note", "Before you register", "");
  const matchRules = block(blocks, "match_rules", "Match rules", "");
  const conduct = block(blocks, "conduct", "Code of conduct", "");
  const notice = typeof params.notice === "string" ? params.notice : undefined;

  return (
    <>
      <PageHero
        eyebrow={settings.seasonName}
        title="Player registration"
        lede="Fill in the form once. The desk uses it to run the auction and to put you in Group A or Group B."
      />
      <Frame className="grid gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <aside className="grid min-w-0 content-start gap-5 lg:sticky lg:top-6 lg:self-start">
          <div className="border border-foreground/15 bg-card p-5">
            <p className="flex items-center gap-2 text-xs tracking-[0.2em] text-primary uppercase">
              <IndianRupee className="size-4" aria-hidden="true" /> Auction base price
            </p>
            <p className="mt-2 font-display text-5xl">{rs(settings.basePrice)}</p>
            <p className="mt-2 text-sm text-muted-foreground">Bidding for every player starts here.</p>
          </div>
          <Prose text={note.body} className="space-y-4 font-serif text-lg leading-relaxed" />
          <ul className="grid gap-3 text-sm">
            <li className="flex gap-3">
              <Gavel className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>The desk runs the auction and places you in one of two groups.</span>
            </li>
            <li className="flex gap-3">
              <Shirt className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>Both groups are Classic Strikers and wear the same jersey.</span>
            </li>
          </ul>
        </aside>

        <section className="min-w-0 border border-foreground bg-card">
          <header className="bg-primary px-5 py-3 text-sm tracking-[0.18em] text-primary-foreground uppercase">
            Player registration form
          </header>
          <div className="grid grid-cols-1 gap-6 p-5 sm:p-8">
            {notice === "sent" ? (
              <div role="status" className="flex items-start gap-3 border border-primary/40 bg-primary/5 p-4">
                <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="font-serif text-xl">You are registered.</p>
                  <p className="text-sm text-muted-foreground">
                    The desk has your details. You are now on the{" "}
                    <Link href="/players" className="underline underline-offset-4">
                      registered players list
                    </Link>
                    .
                  </p>
                </div>
              </div>
            ) : (
              <Flash code={notice} />
            )}
            {settings.registrationOpen ? (
              <form action="/api/register" method="post" encType="multipart/form-data" className="grid min-w-0 grid-cols-1 gap-8">
                <Stepper
                  labels={["Details", "Profile", "Stats", "Rules"]}
                  submit={
                    <Button type="submit" className="h-12 px-8 text-base">
                      Submit my registration
                    </Button>
                  }
                >
                  {PlayerSections({ prefix: "reg" })}
                  <Section step="4" title="Rules and code of conduct" hint="Read both, then accept them to register.">
                    <div className="max-h-80 overflow-y-auto border border-foreground/15 bg-background p-4">
                      <h3 className="font-serif text-xl">{matchRules.title}</h3>
                      <div className="mt-3 text-sm [&_span]:text-base">
                        <RuleList text={matchRules.body} />
                      </div>
                      <h3 className="mt-6 font-serif text-xl">{conduct.title}</h3>
                      <div className="mt-3 text-sm [&_span]:text-base">
                        <RuleList text={conduct.body} />
                      </div>
                    </div>
                    <p className="text-sm">
                      The same text is on the{" "}
                      <Link href="/rules" className="underline underline-offset-4">
                        rules page
                      </Link>
                      .
                    </p>
                    <label className="flex items-start gap-3 text-sm">
                      <input type="checkbox" name="accept_rules" required className="mt-1 size-4 accent-primary" />
                      <span>I have read the match rules and the code of conduct, and I accept them. The details above are true.</span>
                    </label>
                    <label className="flex items-start gap-3 text-sm">
                      <input type="checkbox" name="accept_photo" required className="mt-1 size-4 accent-primary" />
                      <span>
                        I agree that my photo, name and playing profile are shown on the club website and on the auction screen. If I am under 18, a parent or guardian agrees for me. My phone number and email stay private.
                      </span>
                    </label>
                  </Section>
                </Stepper>
                <div className="absolute -left-[9999px] h-0 overflow-hidden" aria-hidden="true">
                  <label>
                    Leave this empty
                    <input name="hp_field" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
              </form>
            ) : (
              <p className="font-serif text-xl">Registration is closed. The list is with the desk.</p>
            )}
          </div>
        </section>
      </Frame>
    </>
  );
}
