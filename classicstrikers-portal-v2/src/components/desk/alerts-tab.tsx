import { selectClass } from "@/components/field";
import { Button } from "@/components/ui/button";

export function AlertsTab({ subscribers }: { subscribers: number }) {
  return (
    <div className="grid gap-4">
      <p className="border-l-4 border-primary bg-card px-4 py-3 text-sm">
        Visitors who tap &quot;Get match alerts on this device&quot; in the website footer get these as phone or computer notifications, free. {subscribers} {subscribers === 1 ? "device is" : "devices are"} subscribed. A notification also goes out by itself when you start live scoring a match. iPhones only receive alerts after the site is added to the home screen.
      </p>
      <form action="/api/desk/alerts" method="post" className="grid max-w-lg gap-3 border border-foreground/15 bg-card p-4">
        <h2 className="font-serif text-2xl">Send an alert</h2>
        <label className="grid gap-1.5 text-sm">
          Title
          <input name="title" required maxLength={80} placeholder="Auction starts at 7 pm" className={selectClass} />
        </label>
        <label className="grid gap-1.5 text-sm">
          Message (optional)
          <input name="body" maxLength={160} placeholder="Open the board to follow live" className={selectClass} />
        </label>
        <label className="grid gap-1.5 text-sm">
          Opens this page
          <select name="url" className={selectClass} defaultValue="/">
            <option value="/">Home</option>
            <option value="/auction">Auction</option>
            <option value="/live">Live scores</option>
            <option value="/tournament">Fixtures and results</option>
            <option value="/polls">Fan polls</option>
            <option value="/recap">Season recap</option>
          </select>
        </label>
        <Button type="submit" className="h-10 w-fit">
          Send to everyone
        </Button>
      </form>
    </div>
  );
}
