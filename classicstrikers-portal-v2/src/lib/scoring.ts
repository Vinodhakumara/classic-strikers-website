export type Ball = { id: number; innings: 1 | 2; runs: number; extra: string; wicket: boolean; batter?: string | null; partner?: string | null; bowler?: string | null };

export type InningsScore = { runs: number; wickets: number; legalBalls: number; overs: string; thisOver: string[] };

export function scoreOf(balls: Ball[]): InningsScore {
  let runs = 0;
  let wickets = 0;
  let legal = 0;
  const symbols: { symbol: string; over: number }[] = [];
  for (const ball of balls) {
    const penalty = ball.extra === "wd" || ball.extra === "nb" ? 1 : 0;
    const over = Math.floor(legal / 6);
    runs += ball.runs + penalty;
    if (ball.wicket) wickets += 1;
    if (penalty === 0) legal += 1;
    const extra = ball.runs > 0 ? `+${ball.runs}` : "";
    const base = ball.extra === "wd" ? `Wd${extra}` : ball.extra === "nb" ? `Nb${extra}` : ball.extra === "b" ? `${ball.runs}b` : ball.extra === "lb" ? `${ball.runs}lb` : String(ball.runs);
    symbols.push({ symbol: ball.wicket ? (base === "0" ? "W" : `${base}W`) : base, over });
  }
  const last = symbols.length > 0 ? symbols[symbols.length - 1].over : 0;
  return { runs, wickets, legalBalls: legal, overs: `${Math.floor(legal / 6)}.${legal % 6}`, thisOver: symbols.filter((item) => item.over === last).map((item) => item.symbol) };
}

export type PlayerLine = { id: string; runs: number; balls: number; wickets: number; conceded: number; bowled: number; out: boolean };

/** Per-player figures from the balls that name a batter or bowler. Byes and leg byes are not charged to the bowler or credited to the batter. */
export function playerLines(balls: Ball[]): PlayerLine[] {
  const lines = new Map<string, PlayerLine>();
  const line = (id: string) => {
    const found = lines.get(id) ?? { id, runs: 0, balls: 0, wickets: 0, conceded: 0, bowled: 0, out: false };
    lines.set(id, found);
    return found;
  };
  for (const ball of balls) {
    const penalty = ball.extra === "wd" || ball.extra === "nb" ? 1 : 0;
    if (ball.batter) {
      const batter = line(ball.batter);
      if (ball.extra === "" || ball.extra === "nb") batter.runs += ball.runs;
      if (ball.extra !== "wd") batter.balls += 1;
      if (ball.wicket) batter.out = true;
    }
    if (ball.bowler) {
      const bowler = line(ball.bowler);
      if (ball.extra === "" || penalty === 1) bowler.conceded += ball.runs + penalty;
      if (penalty === 0) bowler.bowled += 1;
      if (ball.wicket) bowler.wickets += 1;
    }
  }
  return [...lines.values()];
}

/** Who is likely at the crease and bowling for the next ball: strike swaps on odd runs and at the end of an over. */
export function nextCrease(balls: Ball[]): { striker: string; partner: string; bowler: string } {
  const last = balls[balls.length - 1];
  if (!last) return { striker: "", partner: "", bowler: "" };
  let striker = last.batter ?? "";
  let partner = last.partner ?? "";
  let bowler = last.bowler ?? "";
  if (last.runs % 2 === 1) [striker, partner] = [partner, striker];
  const legal = balls.filter((ball) => ball.extra !== "wd" && ball.extra !== "nb").length;
  const lastLegal = last.extra !== "wd" && last.extra !== "nb";
  if (lastLegal && legal > 0 && legal % 6 === 0) {
    [striker, partner] = [partner, striker];
    bowler = "";
  }
  if (last.wicket && last.batter) {
    if (striker === last.batter) striker = "";
    else if (partner === last.batter) partner = "";
  }
  return { striker, partner, bowler };
}
