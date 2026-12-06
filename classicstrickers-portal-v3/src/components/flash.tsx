const messages: Record<string, string> = {
  saved: "Saved. The site is showing this now.",
  sold: "Sold. The board and the auction page are updated.",
  undone: "Undone.",
  pwdone: "Password changed. Use the new one next time you sign in.",
  pwwrong: "The current password is not right.",
  pwbad: "The new password must be at least 8 characters and typed the same twice.",
  withdrawn: "You have withdrawn. You are off the player list.",
  sent: "You are registered. The desk will see your entry at the auction.",
  photo: "That photo could not be used. Choose a JPG, PNG or WebP photo under 10 MB.",
  rules: "Accept the match rules and the code of conduct to register.",
  mismatch: "That password does not match.",
  unset: "The desk password is not set on this copy of the site yet. It needs at least 8 characters.",
  locked: "Sign in to the club desk first.",
  taken: "That mobile number is already registered. Each player can register once.",
  email_taken: "That email is already registered. Each player can register once.",
  profile_taken: "That CricHeroes profile is already registered.",
  name: "Enter your real full name, first and last name.",
  phone: "Enter your real 10-digit Indian mobile number, the one registered on CricHeroes.",
  email: "Enter your real email address. Made-up and temporary addresses are not accepted.",
  closed: "Registration is closed.",
  invalid: "Check the form and try again.",
  slow: "Too many tries. Wait a little, then try again.",
  full: "The list is full. The desk can clear a place.",
  slug: "That page address is already in use.",
  consent: "Tick the box to agree that your photo and playing profile are shown on the club website.",
  squadfull: "That group already has the largest squad the desk allows.",
  purse: "That price is above what the group has left to spend.",
  nopick: "Tick at least one player first.",
  price: "The price must be a whole number of rupees, at least the base price.",
};

const alerts = new Set(["pwwrong", "pwbad", "email_taken", "profile_taken", "name", "phone", "email", "photo", "rules", "price", "mismatch", "unset", "locked", "taken", "closed", "invalid", "slow", "full", "slug", "consent", "squadfull", "purse", "nopick"]);

export function Flash({ code }: { code?: string }) {
  if (!code || !messages[code]) return null;
  const alert = alerts.has(code);
  return (
    <p
      role={alert ? "alert" : "status"}
      className={
        alert
          ? "border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm"
          : "border border-foreground/20 bg-card px-4 py-3 text-sm"
      }
    >
      {messages[code]}
    </p>
  );
}
