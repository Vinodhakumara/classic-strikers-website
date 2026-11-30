import { Flash } from "@/components/flash";
import { Frame } from "@/components/frame";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function Login({ configured, notice }: { configured: boolean; notice?: string }) {
  return (
    <Frame className="py-12">
      <div className="mx-auto max-w-md border border-foreground bg-card">
        <header className="bg-primary px-4 py-2 text-sm tracking-[0.16em] text-primary-foreground uppercase">
          Club desk
        </header>
        <div className="grid gap-4 p-5">
          <h1 className="font-serif text-3xl">Sign in</h1>
          <p className="font-serif text-lg leading-snug">
            The desk is where the club opens registration, runs the auction, posts results, and adds the next page.
          </p>
          <Flash code={notice} />
          {configured ? null : (
            <p className="text-sm" role="status">
              This copy of the site has no desk password yet. Set one of at least 8 characters, then sign in with it.
            </p>
          )}
          <form action="/api/desk/login" method="post" className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="desk-password">Password</Label>
              <Input id="desk-password" name="password" type="password" autoComplete="current-password" required className="h-10 bg-background" />
            </div>
            <Button type="submit" className="h-10">
              Open the desk
            </Button>
          </form>
        </div>
      </div>
    </Frame>
  );
}
