import { getMatches, getSeries, getSettings } from "@/lib/data";

function escape(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function compact(date: string): string {
  return date.replaceAll("-", "");
}

function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export async function GET() {
  const [matches, series, settings] = await Promise.all([getMatches(), getSeries(), getSettings()]);
  const [a, b] = series.sides;
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const events = matches
    .filter((match) => match.playedOn)
    .map((match) =>
      [
        "BEGIN:VEVENT",
        `UID:${match.id}@classic-strikers`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${compact(match.playedOn as string)}`,
        `DTEND;VALUE=DATE:${compact(nextDay(match.playedOn as string))}`,
        `SUMMARY:${escape(`${settings.clubName}: ${match.label} (${a.name} v ${b.name})`)}`,
        match.venue ? `LOCATION:${escape(match.venue)}` : "",
        match.summary ? `DESCRIPTION:${escape(match.summary)}` : "",
        "END:VEVENT",
      ]
        .filter(Boolean)
        .join("\r\n"),
    );
  const body = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${settings.clubName}//Fixtures//EN`,
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escape(settings.clubName)} fixtures`,
    ...events,
    "END:VCALENDAR",
  ].join("\r\n");
  return new Response(body + "\r\n", {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'inline; filename="classic-strikers-fixtures.ics"',
      "cache-control": "public, max-age=300",
    },
  });
}
