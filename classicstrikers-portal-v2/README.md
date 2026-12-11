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
- Live scoring (migration 017): in the desk Live scoring tab start a match (overs, wickets, who bats first), tap runs ball by ball (wide, no ball, byes, leg byes, wicket), move to the second innings and finish. The public `/live` page and a home banner update by themselves; finishing writes the scores and winner onto the match card. Wides and no balls add a run and are not counted as legal balls.
- Share cards (no paid service): 1080x1350 PNG images for a sold player, man of the match and each group's squad at `/share/sold/<player id>`, `/share/motm/<match id>` and `/share/squad/<1 or 2>`, with Share buttons on the player, tournament and squads pages. Photos follow the same visibility rules as the site.
- Fan polls (migration 018): the desk Fan polls tab publishes a question with 2 to 6 options; fans vote once per phone at `/polls` and see the bars after voting.
- Sponsors page at `/sponsors`, sponsor logos along the bottom of the auction board, printable fixtures and table at `/tournament/print`, and a gallery that shows earlier tournaments under their own headings.
- Health and safety: `/api/health` for uptime checks, `npm run doctor` before starting, an automatic backup on every start of `start.sh` / `start-windows.bat`, an offline page served by a small service worker, and `npm test` for the scoring and CSP maths.
- Scorer login: the desk Security tab sets a separate scorer password (or set `SCORER_PASSWORD` in the environment). Signing in with it shows only Live scoring, so a volunteer can score without seeing players, the auction or settings.
- Live scoring can also record who is batting and bowling each ball. Strike swaps on odd runs and at the end of an over, the bowler is cleared at the end of an over, and at the end the per-player runs, balls, wickets and overs are written into the match scorecards (so the leaderboard and player pages fill themselves). The desk suggests a man of the match.
- Bid steps (desk Auction tab): quick bid buttons follow price bands, for example `1000:50,5000:100,*:250`. Every new bid already restarts the full bid timer, which stops last-second sniping.
- Import players from CSV (desk Players tab), daily automatic backups into `backups/` (last 14, no passwords), Season recap at `/recap`, a Check-in tab for match day, a Visitors tab (page views kept in your own database, no cookies), free web-push match alerts (footer button, desk Alerts tab; also fires when live scoring starts) and `npm run loadtest` to rehearse an auction with many viewers.
- Registration checks: Indian mobile format, no placeholder numbers, real-looking name and email, no throwaway mail domains, existing mail domain, and one entry per mobile, email and CricHeroes profile.

## Desk password

`ADMIN_PASSWORD` (a secret) always works as the master password. A password changed from the desk (Security tab) works as well.

- Instagram reels and updates (migration 015, free, no Instagram API or paid widget): the desk Instagram tab takes a reel or post link, a caption and a cover picture, and the home page shows the latest four plus a full Reels and updates page. Instagram is only contacted when a visitor taps play, and the section stays empty instead of breaking the page if anything fails.

## Run locally

- Windows: install Node.js LTS (version 20 or newer) from https://nodejs.org, then double-click `start-windows.bat`.
- Mac or Linux: run `./start.sh`.
- Either way the website is at http://127.0.0.1:4177 and the desk at http://127.0.0.1:4177/desk. Wait for the word Ready in the window, then refresh.
- Use `127.0.0.1`, not `localhost`, and the exact port 4177. If port 4177 is busy, close the other window or change the port in `package.json`.
- The start scripts build the site and run it in production mode, which is the most reliable way to run it on a normal computer. `npm run dev` is only for development.
- ERR_EMPTY_RESPONSE means the server stopped or another program owns port 4177: close every old window and run the start script again.
- If it still fails, send the last lines shown in the window.

- Local data: the start scripts keep everything (players, auctions, Instagram items) in the `.data` folder, so it survives restarts. Back that folder up and never delete it. Without `STRIKERS_DATA_DIR` or `DATABASE_URL` the data lives in memory and resets on every restart.
- Instagram: nothing appears on the website until you add items in the desk Instagram tab (or at least save your username, which shows a Follow link on the home page).

## If the page shows ERR_EMPTY_RESPONSE or errors like "relation already exists"

An earlier version could leave a half-built `.data` folder when the site was built. Close the window, delete the `.data` folder (only if you have not entered real data yet), then run the start script again. The build no longer touches `.data`, and each database update now applies completely or not at all.

## Playing reels on the website for free

In the desk Instagram tab, add the reel's video file (MP4 or WebM, up to 50 MB) to an item. Visitors then watch just the video on your site, with no Instagram player around it, and nothing is downloaded until they tap play (migration 016, no paid service). Without a video file the item still opens Instagram's own player. To get the file, open your own reel in the Instagram app, tap the three dots and choose Save or Download video, or use your phone's screen recording as a fallback. Prefer MP4 (H.264); some iPhone HEVC files do not play in every browser.

## Instagram: videos and a full sliding row

- Reels: paste the link and a cover; optionally upload the video file (MP4 or WebM, 50 MB) so it plays on your own site, otherwise Instagram's player opens on tap.
- The home page shows everything as one sliding row (latest 12). Slide it with the mouse (drag), a finger (swipe), the arrows or the keyboard; the Reels and updates page lists all items and has a tap-to-load live feed of the whole account (needs the username saved in the desk Instagram tab). It is free and loads from Instagram only when tapped.

### Why a reel might not play

Instagram does not let other websites play most reels inside the page, so an embed often only shows "Watch on Instagram". A reel with no uploaded video file now shows a "Watch on Instagram" button that opens Instagram; upload the video file in the desk Instagram tab to make it play on the website. Use H.264 MP4 or WebM up to 50 MB: HEVC/H.265 files (an iPhone camera option) are rejected because most browsers cannot play them.
