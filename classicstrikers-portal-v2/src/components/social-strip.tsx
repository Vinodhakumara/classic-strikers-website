import { ClubLink, Frame, SectionTitle } from "@/components/frame";
import { SocialRow } from "@/components/social-row";
import { SocialCard } from "@/components/social-card";
import { getInstagramHandle, getSocialPosts } from "@/lib/social";

export async function SocialStrip() {
  const [posts, handle] = await Promise.all([getSocialPosts(12), getInstagramHandle()]);
  if (posts.length === 0 && !handle) return null;
  return (
    <Frame className="mt-20">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionTitle eyebrow={handle ? `@${handle}` : "Instagram"} title="Reels and updates" />
        <ClubLink href="/updates" tone="ghost">
          See all updates
        </ClubLink>
      </div>
      {posts.length === 0 ? (
        <p className="mt-6 font-serif text-xl">
          Reels and match updates are on our Instagram.{" "}
          <a href={`https://www.instagram.com/${handle}/`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            Follow @{handle}
          </a>
        </p>
      ) : null}
      {posts.length > 0 ? (
        <SocialRow label="Reels and updates">
          {posts.map((post) => (
            <div key={post.id} className="flex w-64 shrink-0 snap-start sm:w-72">
              <SocialCard id={post.id} kind={post.kind} code={post.code} caption={post.caption} hasVideo={post.hasVideo} />
            </div>
          ))}
        </SocialRow>
      ) : null}
    </Frame>
  );
}
