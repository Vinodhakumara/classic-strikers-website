alter table registrations add column edit_token text;
create unique index registrations_edit_token_idx on registrations (edit_token) where edit_token is not null;
alter table registrations add column contact_checked boolean not null default false;

create table audit_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  action text not null,
  detail text not null default '',
  undo jsonb
);

create table match_stats (
  match_id text not null references matches (id) on delete cascade,
  registration_id text not null references registrations (id) on delete cascade,
  runs int not null default 0,
  balls int not null default 0,
  wickets int not null default 0,
  runs_conceded int not null default 0,
  balls_bowled int not null default 0,
  primary key (match_id, registration_id)
);

create table media (
  id text primary key,
  kind text not null check (kind in ('gallery', 'sponsor')),
  title text not null default '',
  link text not null default '',
  mime text not null,
  data bytea not null,
  sort int not null default 100,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

insert into settings (key, value) values ('block_player', ''), ('block_bid', '0')
  on conflict (key) do nothing;
