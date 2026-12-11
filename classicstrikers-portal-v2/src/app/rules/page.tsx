import { Suspense } from "react";
import { ClubLink, Frame, Opening, PageHero } from "@/components/frame";
import { Prose } from "@/components/prose";
import { RuleList } from "@/components/rules";
import { block, getBlocks } from "@/lib/data";

export const metadata = { title: "Rules and code of conduct" };

export default function RulesPage() {
  return (
    <Suspense fallback={<Opening label="Rules" />}>
      <RulesBody />
    </Suspense>
  );
}

async function RulesBody() {
  const blocks = await getBlocks();
  const format = block(blocks, "rules", "Tournament format", "");
  const matchRules = block(blocks, "match_rules", "Match rules", "");
  const conduct = block(blocks, "conduct", "Code of conduct", "");

  return (
    <>
      <PageHero
        eyebrow="Before you play"
        title="Rules and code of conduct"
        lede="Every registered player agrees to these. They are the standard rules for tennis-ball cricket matches, and the organisers can update them."
      />
      <Frame className="grid gap-14 py-12">
        <section className="max-w-3xl">
          <h2 className="font-serif text-3xl">{format.title}</h2>
          <Prose text={format.body} className="mt-4 space-y-4 font-serif text-xl leading-relaxed" />
        </section>
        <section id="match-rules" className="scroll-mt-6 max-w-3xl">
          <h2 className="font-serif text-3xl">{matchRules.title}</h2>
          <div className="mt-6">
            <RuleList text={matchRules.body} />
          </div>
        </section>
        <section id="conduct" className="scroll-mt-6 max-w-3xl">
          <h2 className="font-serif text-3xl">{conduct.title}</h2>
          <div className="mt-6">
            <RuleList text={conduct.body} />
          </div>
        </section>
        <div>
          <ClubLink href="/register">Register as a player</ClubLink>
        </div>
      </Frame>
    </>
  );
}
