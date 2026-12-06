# Classic Strikers

Club site and desk for Classic Strikers. One club, two groups (Group A and Group B) wearing the same jersey. Players fill in a registration form (CricHeroes mobile number, email, playing role, batting style and order, CricHeroes stats, and acceptance of the match rules and code of conduct). The desk runs the auction, starting every player at a base price of 500 CSP, Classic Strikers points (editable), places players in a group, and records match results. The group with the most match wins takes the tournament. Rules, news, panels and extra club pages are all edited from the desk.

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
- Auction groups (migration 009, desk only): each tournament starts with four editable groups (Group A to D) for running the auction. Add more, rename, move players in or out one by one or in bulk from the Players tab, or share the ungrouped players evenly at random. The desk can draw a random player from one group, and the board screen and captain panel tag the player on the block with their group. Not to be confused with the two teams players are sold to.
- CSP (Classic Strikers points, migration 010): prices, bids, base price and purses are all in CSP. Whatever a player is sold for earns them that many CSP, kept on their profile (matched by mobile number across every tournament) until the desk uses or clears it in the desk CSP points tab. Players see their balance and history on their own page; the public player page shows the balance only. Undoing a sale or returning a player to the pool takes the points back; deleting a player or a tournament also removes the points earned there.
- Themes (migration 011): every tournament has its own theme, chosen in the desk Theme tab: Classic Strikers, Mahabharat, Ramayana, History or Panch-Parva Trophy (fire vs water; ships its own tournament logo and the Agneyastra Strikers and Varunastra Warriors logos under `public/themes/panch-parva`, applied with the "Also use the logos and team names" option), an optional own main colour, a tagline, a home banner picture, a tournament logo that replaces the club crest, and a logo for each of the two teams (migration 012) shown on the tournament table, squads, auction, board and captain pages. Every match can also have its own logo (migration 013), added in the desk Matches tab and shown beside the match on the tournament page. The website shows the live tournament's theme, and copying a tournament copies its theme settings.
- Equal groups (a note only, not enforced): both groups should end with the same number of players. Players nobody buys are marked unsold (migration 014); draws take players who have not been through the auction first, and the desk Auction tab lists the unsold players so either group can pick one at the base price.
- Desk image uploads (theme, match logos, gallery) are resized in the browser before upload so large phone photos do not fail on the host.
- Home page countdown to the registration deadline or the auction, grouped menu, sticky Register button on phones, a step-by-step registration form, light and dark themes, install-to-home-screen manifest, sitemap and security headers.
- Desk extras: hide a player's photo, bulk actions, captains, a waiting list once the player cap is reached, squad size and purse limits, a bid log, an optional tiebreak for a level series, and a one-click full backup (JSON).
- Registration checks: Indian mobile format, no placeholder numbers, real-looking name and email, no throwaway mail domains, existing mail domain, and one entry per mobile, email and CricHeroes profile.

## Desk password

`ADMIN_PASSWORD` (a secret) always works as the master password. A password changed from the desk (Security tab) works as well.
