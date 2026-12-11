import { CheckCircle2, XCircle } from "lucide-react";

const messages: Record<string, string> = {
  saved: "Saved. The site is showing this now.",
  sold: "Sold. The board and the auction page are updated.",
  unsold: "Marked unsold. The player is back in the pool.",
  auction_created: "Auction created. Make it live when you are ready to run it.",
  auction_live: "That auction is live now. The board and every page follow it.",
  auction_removed: "Auction removed.",
  auction_busy: "An auction that is live or has sold players cannot be removed.",
  auction_name: "Give the auction a name of 2 to 60 characters.",
  auction_full: "That is the most auctions the desk can keep (20). Remove an empty one first.",
  managing: "Switched. You are managing this tournament now.",
  tournament_created: "Tournament created and switched to. It is not live on the website yet.",
  tournament_live: "That tournament is live now. The website, registration and the board follow it.",
  tournament_removed: "Tournament removed.",
  tournament_busy: "A live tournament, or one with players or matches, cannot be removed.",
  tournament_name: "Give the tournament a name of 2 to 60 characters.",
  tournament_full: "That is the most tournaments the desk can keep (30).",
  undone: "Undone.",
  pwdone: "Password changed. Use the new one next time you sign in.",
  pwwrong: "The current password is not right.",
  pwbad: "The new password must be at least 8 characters and typed the same twice.",
  withdrawn: "You have withdrawn. You are off the player list.",
  rejoined: "Welcome back. You are on the player list again.",
  sent: "You are registered. The organisers will see your entry at the auction.",
  photo: "That photo could not be used. Choose a JPG, PNG or WebP photo under 10 MB.",
  rules: "Accept the match rules and the code of conduct to register.",
  mismatch: "That password does not match.",
  unset: "The desk password is not set on this copy of the site yet. It needs at least 8 characters.",
  locked: "Sign in to the club desk first.",
  taken: "That mobile number is already registered. Each player can register once.",
  email_taken: "That email is already registered. Each player can register once.",
  profile_taken: "That CricHeroes profile is already registered.",
  name: "Enter your real name, at least 3 letters. Made-up names like Test are not accepted.",
  phone: "Enter your real 10-digit Indian mobile number, the one registered on CricHeroes.",
  email: "Enter your real email address. Made-up and temporary addresses are not accepted.",
  closed: "Registration is closed.",
  invalid: "Check the form and try again.",
  profile: "That CricHeroes link is not accepted. Paste the profile link from the CricHeroes app or website (cricheroes.com or chshare.link), or leave it empty.",
  stats: "One of your CricHeroes numbers is not valid. Use whole numbers for matches, runs and wickets, numbers like 24.5 for averages, and 87* for highest score. Leave a box empty if it does not apply.",
  slow: "Too many tries. Wait a little, then try again.",
  full: "The list is full. The organisers can clear a place.",
  slug: "That page address is already in use.",
  consent: "Tick the box to agree that your photo and playing profile are shown on the club website.",
  pick_busy: "Take the player on the block off first, then pick from the unsold list.",
  squadfull: "That group already has the largest squad the desk allows.",
  purse: "That price is above what the group has left to spend.",
  nopick: "Tick at least one player first.",
  theme_contrast: "That colour is too light to read on the website. Pick a darker one.",
  theme_nofile: "Choose a picture first, then press Upload.",
  theme_removed: "Picture removed.",
  social_url: "That is not an Instagram link. Open the reel or post, copy its link (it looks like instagram.com/reel/…) and paste it here.",
  social_video: "That video could not be used. Choose an MP4 (H.264) or WebM file up to 50 MB. Videos saved as HEVC/H.265 (some iPhone settings) do not play in most browsers: choose Most Compatible in the iPhone camera format settings or export as H.264.",
  import_empty: "That file has no players. The first row must be the column names, then one player per row.",
  import_big: "Import at most 400 players at a time.",
  import_cols: "The first row must include Name, Phone and Email columns.",
  alert_bad: "Give the alert a title of 2 to 80 characters.",
  steps_bad: "Write the bid steps like 1000:50,5000:100,*:250 (up to 1000 CSP add 50, up to 5000 add 100, above that add 250).",
  scorer_on: "Scorer password saved. A scorer who signs in with it can only open Live scoring.",
  scorer_off: "Scorer password removed. Scorers can no longer sign in.",
  scorer_bad: "The scorer password must be at least 6 characters.",
  poll_invalid: "A poll needs a question of at least 5 letters and 2 to 6 different options, one per line.",
  poll_full: "That is the most polls one tournament can have. Remove an old one first.",
  removed: "Removed.",
  live_over: "This innings is over. Start the next innings or finish the match.",
  social_handle: "That is not a valid Instagram username. Use letters, numbers, dots and underscores, for example classic_strikers.",
  theme_saved: "Theme saved. The website now shows it if this is the live tournament.",
  group_added: "Auction group added.",
  group_removed: "Auction group removed. Any players it had are now without a group.",
  group_moved: "Players moved to the auction group.",
  group_cleared: "Players taken out of their auction group.",
  group_split: "Players without a group were shared out evenly across the auction groups.",
  csp_amount: "Enter a whole number of CSP, at least 1.",
  csp_over: "That is more CSP than the player has.",
  csp_zero: "This player has no CSP to clear.",
  csp_used: "CSP used and taken off the player's balance.",
  csp_added: "CSP added to the player's balance.",
  csp_cleared: "The player's CSP balance was cleared to zero.",
  group_dup: "Another auction group already has that name. Pick a different one.",
  group_name: "Give the auction group a name of 1 to 40 characters.",
  group_full: "That is the most auction groups one tournament can have.",
  group_empty: "Nobody is left to draw from that group. Pick another group or add players to it.",
  group_nobody: "Every player in the pool already has an auction group.",
  price: "The price must be a whole number of CSP, at least the base price.",
};

const alerts = new Set(["alert_bad", "import_empty", "import_big", "import_cols", "steps_bad", "scorer_bad", "poll_invalid", "poll_full", "social_url", "social_video", "social_handle", "live_over", "pwwrong", "pwbad", "email_taken", "profile_taken", "name", "phone", "email", "photo", "rules", "price", "mismatch", "unset", "locked", "taken", "closed", "invalid", "profile", "stats", "slow", "full", "slug", "consent", "squadfull", "pick_busy", "purse", "nopick", "auction_busy", "auction_name", "auction_full", "tournament_busy", "tournament_name", "tournament_full", "csp_amount", "csp_over", "csp_zero", "group_dup", "theme_contrast", "theme_nofile", "group_name", "group_full", "group_empty", "group_nobody"]);

const alertSent = /^alert_sent-(\d+)$/;
const importDone = /^imported-(\d+)-(\d+)$/;

function text(code: string): string | undefined {
  const done = importDone.exec(code);
  if (done) {
    const skipped = Number(done[2]);
    return `Imported ${done[1]} ${Number(done[1]) === 1 ? "player" : "players"}.${skipped > 0 ? ` ${skipped} skipped: a missing or invalid name, phone or email, or already registered with that phone, email or CricHeroes link.` : ""}`;
  }
  const sent = alertSent.exec(code);
  if (sent) return `Alert sent to ${sent[1]} ${Number(sent[1]) === 1 ? "device" : "devices"}.`;
  return messages[code];
}

export function noticeText(code: string): string | undefined {
  return text(code);
}

const good = new Set(["imported", "saved", "sold", "unsold", "auction_created", "auction_live", "auction_removed", "managing", "tournament_created", "tournament_live", "tournament_removed", "csp_used", "csp_added", "csp_cleared", "theme_saved", "theme_removed", "group_added", "group_removed", "group_moved", "group_cleared", "group_split", "undone", "pwdone", "withdrawn", "rejoined", "sent"]);

export function Flash({ code }: { code?: string }) {
  const message = code ? text(code) : undefined;
  if (!code || !message) return null;
  if (alerts.has(code)) {
    return (
      <div
        role="alert"
        className="notice-shake flex items-start gap-3 border-2 border-destructive bg-destructive px-4 py-4 text-base font-semibold text-white shadow-lg dark:text-[#1c1412]"
      >
        <XCircle className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
        <p>{message}</p>
      </div>
    );
  }
  return (
    <p
      role="status"
      className={
        (good.has(code) || importDone.test(code) || alertSent.test(code))
          ? "flex items-start gap-3 border-2 border-primary/50 bg-primary/10 px-4 py-3 text-sm font-medium"
          : "border border-foreground/20 bg-card px-4 py-3 text-sm"
      }
    >
      {good.has(code) || importDone.test(code) || alertSent.test(code) ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /> : null}
      <span>{message}</span>
    </p>
  );
}
