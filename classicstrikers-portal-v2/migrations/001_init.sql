create table settings (
  key text primary key,
  value text not null
);

create table blocks (
  slot text primary key,
  title text not null default '',
  body text not null default '',
  sort int not null default 0,
  updated_at timestamptz not null default now()
);

create table pages (
  id text primary key,
  slug text not null unique,
  title text not null,
  summary text not null default '',
  body text not null default '',
  show_in_nav boolean not null default true,
  sort int not null default 100,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table updates (
  id text primary key,
  title text not null,
  body text not null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table teams (
  id int primary key check (id in (1, 2)),
  name text not null,
  short_name text not null,
  note text not null default ''
);

create table registrations (
  id text primary key,
  full_name text not null,
  phone text not null,
  email text not null default '',
  role text not null,
  batting text not null default '',
  bowling text not null default '',
  experience text not null default '',
  area text not null default '',
  notes text not null default '',
  status text not null default 'registered',
  team_id int references teams (id),
  auction_price int,
  created_at timestamptz not null default now(),
  check (char_length(full_name) between 2 and 80),
  check (char_length(phone) between 8 and 16),
  check (status in ('registered', 'sold', 'withdrawn'))
);

create unique index registrations_phone_idx on registrations (phone);

create table matches (
  id text primary key,
  label text not null,
  played_on date,
  venue text not null default '',
  status text not null default 'upcoming',
  team1_score text not null default '',
  team2_score text not null default '',
  winner_team_id int references teams (id),
  summary text not null default '',
  sort int not null default 0,
  created_at timestamptz not null default now(),
  check (status in ('upcoming', 'completed'))
);

insert into settings (key, value) values
  ('club_name', 'Classic Strikers'),
  ('tagline', 'Two sides. Most wins takes the season.'),
  ('season_name', 'Club series'),
  ('registration_open', 'true'),
  ('auction_open', 'false'),
  ('roster_public', 'false'),
  ('contact_line', 'The club desk answers questions about registration and the series.');

insert into teams (id, name, short_name, note) values
  (1, 'Maroon', 'MAR', ''),
  (2, 'Black', 'BLK', '');

insert into blocks (slot, title, body, sort) values
  (
    'about',
    'The club',
    $about$Classic Strikers is our side. This site is the tournament desk, and the first part of the club on the web.

A player registers once. The desk keeps that entry. When the list is ready, the auction places every player on one of two sides. Those sides play the matches on the card. The side with the most wins takes the tournament.

Other parts of the club can be added later from the desk, in the same place, without a new build.$about$,
    10
  ),
  (
    'steps',
    'How a season runs',
    $steps$Register once. Your name stays on the club record.
When the list is ready, the desk opens the auction and places each player on one of the two sides.
The sides play the matches on the card. Most wins takes the tournament.$steps$,
    20
  ),
  (
    'rules',
    'Series rules',
    $rules$There are two sides. Each completed match gives one win to a side, or finishes level.

A level match does not add a win. At the end, the side with more wins takes the tournament. If the wins are equal, the series is shared.

The club desk names the sides, posts the card, and records the result of each match.$rules$,
    30
  ),
  (
    'register_note',
    'Before you register',
    $reg$One entry per player. Use a phone you actually answer. The desk uses it to run the auction and the series, and it is not shown on the public pages.

Register once. If your name is already on the list, the form will say so.$reg$,
    40
  ),
  (
    'auction_note',
    'The auction',
    $auc$After registration, the desk opens the auction and places each player on one of the two sides.

Names appear on this page when the desk publishes the list. Until then, only the counts are public.$auc$,
    50
  ),
  (
    'kit',
    'The shirt',
    $kit$Maroon and black, with white piping. The crest sits on the chest. For a match, the player's name and number go on the back.$kit$,
    60
  ),
  (
    'footer',
    'More of the club',
    $foot$This is the first part of Classic Strikers on the web. More of the club will be added here from the desk.$foot$,
    70
  );

insert into updates (id, title, body, published) values
  (
    'welcome',
    'Registration is open for the club series',
    $news$Put your name in once. When registration closes, the desk auctions the list onto two sides. The side that wins the most matches takes the tournament.

The shirt is maroon and black. The crest is the batsman in the shield.$news$,
    true
  );
