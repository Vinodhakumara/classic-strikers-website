import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Frame, Opening } from "@/components/frame";
import { Prose } from "@/components/prose";
import { getClubPage } from "@/lib/data";

export default function ClubPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<Opening label="Club" />}>
      <ClubBody params={params} />
    </Suspense>
  );
}

async function ClubBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getClubPage(slug);
  if (!page) notFound();
  return (
    <Frame className="py-10">
      <h1 className="max-w-3xl font-serif text-4xl">{page.title}</h1>
      {page.summary ? <p className="mt-3 max-w-3xl font-serif text-xl leading-snug">{page.summary}</p> : null}
      <Prose text={page.body} className="mt-6 max-w-3xl space-y-4 font-serif text-lg leading-relaxed" />
    </Frame>
  );
}
