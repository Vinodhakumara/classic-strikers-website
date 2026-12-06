import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { getMedia, getSettings } from "@/lib/data";

export const metadata = { title: "Gallery" };

export default function GalleryPage() {
  return (
    <Suspense fallback={<Opening label="Gallery" />}>
      <GalleryBody />
    </Suspense>
  );
}

async function GalleryBody() {
  const [settings, items] = await Promise.all([getSettings(), getMedia("gallery")]);
  return (
    <>
      <PageHero eyebrow={settings.seasonName} title="Gallery" lede="Match days and club moments." />
      <Frame className="py-10">
        {items.length === 0 ? (
          <p className="font-serif text-xl">Photos will appear here once the club desk adds them.</p>
        ) : (
          <div className="columns-2 gap-3 sm:gap-4 md:columns-3">
            {items.map((item) => (
              <figure key={item.id} className="mb-3 break-inside-avoid border border-foreground/15 bg-card sm:mb-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/media/${item.id}`} alt={item.title || "Club photo"} loading="lazy" className="w-full" />
                {item.title ? <figcaption className="px-3 py-2 text-sm">{item.title}</figcaption> : null}
              </figure>
            ))}
          </div>
        )}
      </Frame>
    </>
  );
}
