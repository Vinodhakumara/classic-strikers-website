import { Suspense } from "react";
import { Frame, Opening } from "@/components/frame";
import { Prose } from "@/components/prose";
import { WhatsAppShare } from "@/components/share";
import { getNews, getSettings } from "@/lib/data";

export const metadata = { title: "News" };

export default function NewsPage() {
  return (
    <Suspense fallback={<Opening label="News" />}>
      <NewsBody />
    </Suspense>
  );
}

async function NewsBody() {
  const [settings, news] = await Promise.all([getSettings(), getNews(true)]);
  return (
    <Frame className="py-10">
      <p className="text-xs tracking-[0.22em] text-primary uppercase">{settings.clubName}</p>
      <h1 className="mt-2 font-serif text-4xl">News</h1>
      {news.length === 0 ? (
        <p className="mt-6 font-serif text-lg">No notes yet.</p>
      ) : (
        <div className="mt-8 grid max-w-3xl gap-8">
          {news.map((item) => (
            <article key={item.id} className="border-t border-foreground pt-5">
              <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">{item.createdOn}</p>
              <h2 className="mt-1 font-serif text-3xl">{item.title}</h2>
              <Prose text={item.body} className="mt-3 space-y-4 font-serif text-lg leading-relaxed" />
              <div className="mt-4">
                <WhatsAppShare path="/news" text={`${item.title} - Classic Strikers:`} label="Share on WhatsApp" />
              </div>
            </article>
          ))}
        </div>
      )}
    </Frame>
  );
}
