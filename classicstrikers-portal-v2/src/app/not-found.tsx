import { ClubLink, Frame } from "@/components/frame";

export default function NotFound() {
  return (
    <Frame className="py-16">
      <p className="text-xs tracking-[0.22em] text-primary uppercase">Classic Strikers</p>
      <h1 className="mt-2 font-serif text-4xl">That page is not on the card.</h1>
      <p className="mt-4 max-w-xl font-serif text-lg">The address may have changed, or the organisers have not published it.</p>
      <div className="mt-6">
        <ClubLink href="/">Back to the club</ClubLink>
      </div>
    </Frame>
  );
}
