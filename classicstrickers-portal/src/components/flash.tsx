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
  sent: "You are registered. The desk will see your entry at the auction.",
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
  full: "The list is full. The desk can clear a place.",
  slug: "That page address is already in use.",
  consent: "Tick the box to agree that your photo and playing profile are shown on the club website.",
  pick_busy: "Take the player on the block off first, then pick from the unsold list.",
  squadfull: "That group already has the largest squad the desk allows.",
  purse: "That price is above what the group has left to spend.",
  nopick: "Tick at least one player first.",
  theme_contrast: "That colour is too light to read on the website. Pick a darker one.",
  theme_nofile: "Choose a picture first, then press Upload.",
  theme_removed: "Picture removed.",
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

const alerts = new Set(["pwwrong", "pwbad", "email_taken", "profile_taken", "name", "phone", "email", "photo", "rules", "price", "mismatch", "unset", "locked", "taken", "closed", "invalid", "profile", "stats", "slow", "full", "slug", "consent", "squadfull", "pick_busy", "purse", "nopick", "auction_busy", "auction_name", "auction_full", "tournament_busy", "tournament_name", "tournament_full", "csp_amount", "csp_over", "csp_zero", "group_dup", "theme_contrast", "theme_nofile", "group_name", "group_full", "group_empty", "group_nobody"]);

export function noticeText(code: string): string | undefined {
  return messages[code];
}

const good = new Set(["saved", "sold", "unsold", "auction_created", "auction_live", "auction_removed", "managing", "tournament_created", "tournament_live", "tournament_removed", "csp_used", "csp_added", "csp_cleared", "theme_saved", "theme_removed", "group_added", "group_removed", "group_moved", "group_cleared", "group_split", "undone", "pwdone", "withdrawn", "rejoined", "sent"]);

export function Flash({ code }: { code?: string }) {
  if (!code || !messages[code]) return null;
  if (alerts.has(code)) {
    return (
      <div
        role="alert"
        className="notice-shake flex items-start gap-3 border-2 border-destructive bg-destructive px-4 py-4 text-base font-semibold text-white shadow-lg dark:text-[#1c1412]"
      >
        <XCircle className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
        <p>{messages[code]}</p>
      </div>
    );
  }
  return (
    <p
      role="status"
      className={
        good.has(code)
          ? "flex items-start gap-3 border-2 border-primary/50 bg-primary/10 px-4 py-3 text-sm font-medium"
          : "border border-foreground/20 bg-card px-4 py-3 text-sm"
      }
    >
      {good.has(code) ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /> : null}
      <span>{messages[code]}</span>
    </p>
  );
}
