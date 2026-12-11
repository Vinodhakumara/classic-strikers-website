import assert from "node:assert/strict";
import { test } from "node:test";
import { csp, idOk, normalizePhone, purseLeft, purseLow, slugify, validScoreText } from "../src/lib/content.ts";
import { scoreOf, type Ball } from "../src/lib/scoring.ts";

const ball = (runs: number, extra = "", wicket = false, id = 0): Ball => ({ id, innings: 1, runs, extra, wicket });

test("legal balls and runs", () => {
  const score = scoreOf([ball(4), ball(6), ball(1), ball(0), ball(2), ball(1)]);
  assert.equal(score.runs, 14);
  assert.equal(score.legalBalls, 6);
  assert.equal(score.overs, "1.0");
});

test("wides and no balls add a run and do not count as legal balls", () => {
  const score = scoreOf([ball(0, "wd"), ball(2, "nb"), ball(1)]);
  assert.equal(score.runs, 1 + 3 + 1);
  assert.equal(score.legalBalls, 1);
  assert.deepEqual(score.thisOver, ["Wd", "Nb+2", "1"]);
});

test("byes and leg byes count as legal balls with their runs", () => {
  const score = scoreOf([ball(2, "b"), ball(1, "lb")]);
  assert.equal(score.runs, 3);
  assert.equal(score.legalBalls, 2);
});

test("wickets are counted and shown", () => {
  const score = scoreOf([ball(0, "", true), ball(1, "", true)]);
  assert.equal(score.wickets, 2);
  assert.deepEqual(score.thisOver, ["W", "1W"]);
});

test("this over shows only the latest over", () => {
  const balls = [...Array.from({ length: 6 }, () => ball(1)), ball(4), ball(0)];
  assert.deepEqual(scoreOf(balls).thisOver, ["4", "0"]);
  assert.equal(scoreOf(balls).overs, "1.2");
});

test("CSP formatting and purse maths", () => {
  assert.match(csp(500), /500/);
  assert.equal(purseLeft(300, 1000), 700);
  assert.equal(purseLeft(300, 0), null);
  assert.equal(purseLow(950, 1000), true);
  assert.equal(purseLow(100, 1000), false);
});

test("input checks", () => {
  assert.equal(idOk("abc-123"), true);
  assert.equal(idOk("a b"), false);
  assert.equal(idOk("../x"), false);
  assert.equal(slugify("Our Story!"), "our-story");
  assert.equal(validScoreText("87*"), true);
  assert.equal(normalizePhone("98472 61058"), "9847261058");
});

test("bid steps follow the price band", async () => {
  const { bidStepFor, parseBidSteps } = await import("../src/lib/content.ts");
  assert.equal(bidStepFor(500, "1000:50,5000:100,*:250"), 50);
  assert.equal(bidStepFor(1000, "1000:50,5000:100,*:250"), 100);
  assert.equal(bidStepFor(9000, "1000:50,5000:100,*:250"), 250);
  assert.equal(bidStepFor(100, "garbage"), 50);
  assert.equal(parseBidSteps("*:50,1000:10"), null);
  assert.equal(parseBidSteps("1000:50,500:10"), null);
});

test("player figures from balls", async () => {
  const { playerLines } = await import("../src/lib/scoring.ts");
  const b = (runs: number, extra: string, wicket: boolean, batter: string, bowler: string): Ball => ({ id: 0, innings: 1, runs, extra, wicket, batter, bowler });
  const lines = playerLines([b(4, "", false, "A", "X"), b(0, "wd", false, "A", "X"), b(2, "lb", false, "A", "X"), b(1, "nb", false, "A", "X"), b(0, "", true, "A", "X")]);
  const a = lines.find((line) => line.id === "A")!;
  const x = lines.find((line) => line.id === "X")!;
  assert.deepEqual([a.runs, a.balls, a.out], [5, 4, true]);
  assert.deepEqual([x.conceded, x.bowled, x.wickets], [4 + 1 + 0 + 2 + 0, 3, 1]);
});

test("strike and bowler move on after odd runs, overs and wickets", async () => {
  const { nextCrease } = await import("../src/lib/scoring.ts");
  const b = (runs: number, extra: string, wicket: boolean, batter: string, partner: string, bowler: string): Ball => ({ id: 0, innings: 1, runs, extra, wicket, batter, partner, bowler });
  assert.deepEqual(nextCrease([b(1, "", false, "A", "B", "X")]), { striker: "B", partner: "A", bowler: "X" });
  assert.deepEqual(nextCrease([b(0, "", true, "A", "B", "X")]), { striker: "", partner: "B", bowler: "X" });
  const over = [...Array.from({ length: 5 }, () => b(0, "", false, "A", "B", "X")), b(0, "", false, "A", "B", "X")];
  assert.deepEqual(nextCrease(over), { striker: "B", partner: "A", bowler: "" });
});

test("csv import reads quoted cells, tabs and loose column names", async () => {
  const { headerMap, normalizeRow, parseCsv } = await import("../src/lib/csv.ts");
  const rows = parseCsv('Player Name,Mobile,Email ID,Role\n"Rao, Vikram",98 4726 1058,v@gmail.com,all rounder\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[1][0], "Rao, Vikram");
  const map = headerMap(rows[0]);
  assert.deepEqual([map.full_name, map.phone, map.email, map.role], [0, 1, 2, 3]);
  const lists = { roles: ["Batter", "All-rounder", "Bowler"], batting: ["Right-hand", "Left-hand"], order: ["Opener", "Anywhere the team needs"], bowling: ["Right-arm fast"] };
  const row = normalizeRow({ role: "all rounder", batting: "lhb", phone: rows[1][1] }, lists);
  assert.deepEqual([row.role, row.batting, row.batting_order, row.phone], ["All-rounder", "Left-hand", "Anywhere the team needs", "9847261058"]);
  assert.equal(parseCsv("a\tb\n1\t2").length, 2);
});
