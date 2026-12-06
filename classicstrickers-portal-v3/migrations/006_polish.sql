alter table registrations add column photo_hidden boolean not null default false;
alter table registrations add column is_captain boolean not null default false;

alter table registrations drop constraint if exists registrations_status_check;
alter table registrations add constraint registrations_status_check
  check (status in ('registered', 'sold', 'withdrawn', 'waitlist'));

create table auction_bids (
  id bigserial primary key,
  registration_id text not null references registrations (id) on delete cascade,
  kind text not null check (kind in ('open', 'bid', 'sold', 'unsold')),
  amount int not null default 0,
  team_id int references teams (id),
  at timestamptz not null default now()
);
create index auction_bids_at_idx on auction_bids (id desc);

create table rate_limits (
  key text primary key,
  hits int not null,
  reset_at timestamptz not null
);

alter table matches add column motm_id text references registrations (id) on delete set null;

insert into settings (key, value) values
  ('max_players', '400'),
  ('max_squad', '0'),
  ('max_purse', '0'),
  ('registration_deadline', ''),
  ('auction_date', ''),
  ('tiebreak', 'false')
  on conflict (key) do nothing;
