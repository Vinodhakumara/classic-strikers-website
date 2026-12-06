# Classic Strikers

Club site and desk for Classic Strikers. One club, two groups (Group A and Group B) wearing the same jersey. Players fill in a registration form (CricHeroes mobile number, email, playing role, batting style and order, CricHeroes stats, and acceptance of the match rules and code of conduct). The desk runs the auction, starting every player at a base price of Rs. 50 (editable), places players in a group, and records match results. The group with the most match wins takes the tournament. Rules, news, panels and extra club pages are all edited from the desk.

## Run locally

```bash
npm install
ADMIN_PASSWORD="choose-a-long-password" npm run dev
```

Open the site, then open Club desk in the footer. The desk password is the value of `ADMIN_PASSWORD` (at least 8 characters). It is read on the server and is not stored in the page.

Without `DATABASE_URL`, the app uses a local in-memory database and starts from the seed again each time the process starts. With `DATABASE_URL`, `npm run build` applies `migrations/` to Postgres.

Do not put the database URL or the desk password in a committed file.

## What is in the site

- Public: home, player registration (photo, CricHeroes details, rules acceptance), registered players list and player pages, auction page, live auction board at `/board`, tournament table and fixtures (with a calendar file), leaderboard, news, gallery, sponsors, rules, extra club pages.
- Players get a personal link after registering to edit their entry, replace their photo or withdraw.
- Club desk at `/desk`: settings, panels, groups, players (search, filters, CSV export, contact checked flag), auction control for the live board, matches with per-player scorecards, news, extra pages, gallery and sponsor uploads, history with undo, and a Security tab (change password, download a backup).
- Group squads page with spend, purse left and places left; player filters and sorting; player-of-the-match on results; bar charts on the leaderboard and player pages; trading-card player tiles with a captain badge and a gold HIGHEST BID stamp that moves to whoever leads in the live auction; SOLD stamps on sold cards; a SOLD or UNSOLD pop-up on every public page (closes after 5 seconds or on click); a low-money warning when a group has 10% or less of its purse left.
- Several tournaments (migration 008): each has its own players, groups, auctions, matches, news, gallery and sponsors, rules text and limits. One is live on the website; the desk Tournaments tab creates, renames, copies and switches them, and a switcher at the top of the desk chooses which tournament you are editing. The same person can register in each tournament.
- Several auctions: the desk keeps any number of auctions, one is live at a time (migration 007). The board, the stamps and the desk controls follow the live one; each keeps its own player on the block and bid log.
- Home page countdown to the registration deadline or the auction, grouped menu, sticky Register button on phones, a step-by-step registration form, light and dark themes, install-to-home-screen manifest, sitemap and security headers.
- Desk extras: hide a player's photo, bulk actions, captains, a waiting list once the player cap is reached, squad size and purse limits, a bid log, an optional tiebreak for a level series, and a one-click full backup (JSON).
- Registration checks: Indian mobile format, no placeholder numbers, real-looking name and email, no throwaway mail domains, existing mail domain, and one entry per mobile, email and CricHeroes profile.

## Desk password

`ADMIN_PASSWORD` (a secret) always works as the master password. A password changed from the desk (Security tab) works as well.
