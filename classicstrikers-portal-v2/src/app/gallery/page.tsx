import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { getMedia, getSettings, getTournaments, type MediaItem } from "@/lib/data";

export const metadata = { title: "Gallery" };

export default function GalleryPage() {
  return (
    <Suspense fallback={<Opening label="Gallery" />}>
      <GalleryBody />
    </Suspense>
  );
}

async function GalleryBody() {
  const [settings, items, tournaments] = await Promise.all([getSettings(), getMedia("gallery"), getTournaments()]);
  const earlier = (
    await Promise.all(tournaments.filter((item) => !item.live).reverse().map(async (item) => ({ name: item.name, items: await getMedia("gallery", false, item.id) })))
  ).filter((group) => group.items.length > 0);
  return (
    <>
      <PageHero eyebrow={settings.seasonName} title="Gallery" lede="Match days and club moments." />
      <Frame className="grid gap-10 py-10">
        {items.length === 0 && earlier.length === 0 ? (
          <p className="font-serif text-xl">Photos will appear here once the club organisers add them.</p>
        ) : null}
        {items.length > 0 ? <Photos items={items} /> : null}
        {earlier.map((group) => (
          <section key={group.name}>
            <h2 className="mb-4 font-serif text-2xl">{group.name}</h2>
            <Photos items={group.items} />
          </section>
        ))}
      </Frame>
    </>
  );
}

function Photos({ items }: { items: MediaItem[] }) {
  return (
    <div className="columns-2 gap-3 sm:gap-4 md:columns-3">
      {items.map((item) => (
        <figure key={item.id} className="mb-3 break-inside-avoid border border-foreground/15 bg-card sm:mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/media/${item.id}`} alt={item.title || "Club photo"} loading="lazy" className="w-full" />
          {item.title ? <figcaption className="px-3 py-2 text-sm">{item.title}</figcaption> : null}
        </figure>
      ))}
    </div>
  );
}
