import { Suspense } from "react";
import { Frame, Opening, PageHero } from "@/components/frame";
import { ProfileEmbed } from "@/components/profile-embed";
import { SocialCard } from "@/components/social-card";
import { getSettings } from "@/lib/data";
import { getInstagramHandle, getSocialPosts } from "@/lib/social";

export const metadata = { title: "Reels and updates" };

export default function UpdatesPage() {
  return (
    <Suspense fallback={<Opening label="Reels and updates" />}>
      <UpdatesBody />
    </Suspense>
  );
}

async function UpdatesBody() {
  const [settings, posts, handle] = await Promise.all([getSettings(), getSocialPosts(60), getInstagramHandle()]);
  return (
    <>
      <PageHero eyebrow={settings.seasonName} title="Reels and updates" lede="The latest from our Instagram. Tap a reel to play it here." />
      <Frame className="py-10">
        {handle ? (
          <p className="mb-6">
            <a href={`https://www.instagram.com/${handle}/`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center bg-primary px-4 text-sm font-semibold text-primary-foreground">
              Follow @{handle} on Instagram
            </a>
          </p>
        ) : null}
        {handle ? (
          <div className="mb-8">
            <ProfileEmbed handle={handle} />
          </div>
        ) : null}
        {posts.length === 0 ? (
          <p className="font-serif text-xl">Reels and updates will appear here once the club organisers add them.</p>
        ) : (
          <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <SocialCard key={post.id} id={post.id} kind={post.kind} code={post.code} caption={post.caption} hasVideo={post.hasVideo} />
            ))}
          </div>
        )}
        <p className="mt-8 text-sm text-muted-foreground">Nothing from Instagram loads until you tap play. Playing a reel connects to Instagram, which may set its own cookies.</p>
      </Frame>
    </>
  );
}
