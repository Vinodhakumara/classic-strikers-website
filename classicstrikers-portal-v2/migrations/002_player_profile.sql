alter table registrations add column batting_order text not null default '';
alter table registrations add column ch_profile text not null default '';
alter table registrations add column ch_matches int;
alter table registrations add column ch_runs int;
alter table registrations add column ch_high_score text not null default '';
alter table registrations add column ch_bat_avg numeric(6, 2);
alter table registrations add column ch_strike_rate numeric(6, 2);
alter table registrations add column ch_wickets int;
alter table registrations add column ch_economy numeric(5, 2);
alter table registrations add column ch_best_bowling text not null default '';
alter table registrations add column rules_accepted_at timestamptz;

insert into settings (key, value) values ('base_price', '50')
  on conflict (key) do nothing;

update teams set name = 'Group A', short_name = 'A' where id = 1 and name = 'Maroon';
update teams set name = 'Group B', short_name = 'B' where id = 2 and name = 'Black';

update blocks set
  body = $about$Classic Strikers is one club. This site is where the club runs its tournament: players register, the auction splits the registered players into two groups, and the two groups play for the title.

Both groups are Classic Strikers and wear the same jersey. The group with the most match wins takes the tournament.

More parts of the club can be added from the desk, in the same place, without a new build.$about$
  where slot = 'about' and body like 'Classic Strikers is our side.%';

update blocks set
  body = $steps$Fill in the player form once: your details, your playing role, and your CricHeroes stats.
The desk runs the auction and places every registered player in Group A or Group B.
The two groups play the matches on the card in the same Classic Strikers jersey. The group with the most wins takes the tournament.$steps$
  where slot = 'steps' and body like 'Register once.%';

update blocks set
  title = 'Tournament format',
  body = $rules$Classic Strikers is one club, split into two groups for this tournament. Both groups wear the same club jersey.

Each completed match gives one win to the group that won it. A tied match goes to a super over, so every match has a winner unless it is abandoned.

The group with the most match wins takes the tournament. If the wins are level at the end, the desk arranges a deciding match.$rules$
  where slot = 'rules' and body like 'There are two sides.%';

update blocks set
  body = $reg$Fill in the form once, with the details you use on CricHeroes. The desk matches you with your CricHeroes profile by phone number, so give the number your profile is registered with.

Your phone number and email stay with the desk and are never shown on the public pages. Your role, batting details and CricHeroes stats are shown on the auction page once the desk publishes the list.$reg$
  where slot = 'register_note' and body like 'One entry per player.%';

update blocks set
  body = $auc$Once registration closes, the desk runs the auction and places every registered player in Group A or Group B. Bidding for each player starts at the base price.

When the desk publishes the list, the two groups and the price each player went for appear on this page.$auc$
  where slot = 'auction_note' and body like 'After registration, the desk opens%';

update blocks set
  body = $kit$Both groups wear the same maroon and black Classic Strikers jersey, with the club crest on the chest and the player's name and number on the back.$kit$
  where slot = 'kit' and body like 'Maroon and black, with white piping.%';

update blocks set
  body = $foot$Classic Strikers is one club. The tournament desk is the first part of the club on the web, and more will be added here from the desk.$foot$
  where slot = 'footer' and body like 'This is the first part of Classic Strikers%';

update updates set
  title = 'Registration is open for the club tournament',
  body = $news$Fill in the player form once. When registration closes, the desk runs the auction, with every player starting at the base price, and splits the club into two groups.

Both groups wear the same Classic Strikers jersey. The group that wins the most matches takes the tournament.$news$
  where id = 'welcome' and body like 'Put your name in once.%';

insert into blocks (slot, title, body, sort) values
  (
    'match_rules',
    'Match rules',
    $mr$Matches are played with a tennis ball. The ground, the start time and the number of overs are announced by the desk on the match card.
Both groups are Classic Strikers and play in the club jersey.
Report to the ground at least 30 minutes before the start. A player who is not there at the toss may be replaced by the captain.
The captains toss a coin. The winner chooses to bat or bowl.
No bowler may bowl more than one fifth of the overs in the match. In a 10-over match that is 2 overs.
A wide is one extra run and the ball is bowled again. A ball that bounces above shoulder height is a wide.
A no-ball is one extra run and the ball is bowled again, and the next ball is a free hit. A full toss above waist height is a no-ball. Underarm bowling is not allowed.
On a free hit the batter can be out only by a run out.
LBW applies only if both captains agree to it before the toss.
A fielding substitute is allowed for an injury or illness only. A substitute may not bat or bowl.
If the scores are level at the end of the match, each group plays a one-over super over.
Rain, bad light or any other delay is handled by the desk, which may shorten the match or move it to another day.
The umpire's decision is final.$mr$,
    35
  ),
  (
    'conduct',
    'Code of conduct',
    $cc$Play in the spirit of cricket. Respect your own group, the other group, the umpires and the organisers.
Accept the umpire's decision without arguing. Only the captain may speak to the umpire.
No abusive or personal language, threats or discrimination of any kind, on the field or off it.
No alcohol, tobacco or drugs at the ground or during a match.
Be on time and in the club jersey. If you cannot play, tell the desk as early as you can.
Look after the ground, the ball and the equipment, and leave the ground clean.
Never bowl, bat or field with the intent to hurt anyone, and never damage equipment in anger.
The details you give in the form, including your CricHeroes stats, must be true. A false entry can lead to removal.
The desk places players in the groups at the auction and that decision is final.
A breach of this code can bring a warning, a ban from a match, or removal from the tournament. The desk's decision is final.
You play at your own risk. Be fit to play, and wear protective gear where it is needed.$cc$,
    36
  )
on conflict (slot) do nothing;

update settings set value = 'One club. Two groups. Most wins takes the tournament.'
  where key = 'tagline' and value = 'Two sides. Most wins takes the season.';
update settings set value = 'Club tournament' where key = 'season_name' and value = 'Club series';
