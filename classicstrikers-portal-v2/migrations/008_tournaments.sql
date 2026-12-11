create table tournaments (
  id text primary key,
  name text not null check (char_length(name) between 2 and 60),
  created_at timestamptz not null default now()
);

insert into tournaments (id, name)
values ('tournament-1', coalesce(nullif((select value from settings where key = 'season_name'), ''), 'Club tournament'));

insert into settings (key, value) values ('live_tournament', 'tournament-1')
  on conflict (key) do update set value = excluded.value;

create table tournament_settings (
  tournament_id text not null references tournaments (id) on delete cascade,
  key text not null,
  value text not null,
  primary key (tournament_id, key)
);

insert into tournament_settings (tournament_id, key, value)
select 'tournament-1', key, value from settings
where key in (
  'registration_open', 'auction_open', 'roster_public', 'base_price', 'max_players', 'max_squad', 'max_purse',
  'registration_deadline', 'auction_date', 'tiebreak', 'bid_timer_seconds', 'live_auction'
);

alter table registrations add column tournament_id text references tournaments (id);
update registrations set tournament_id = 'tournament-1';
alter table registrations alter column tournament_id set not null;
create index registrations_tournament_idx on registrations (tournament_id);

drop index if exists registrations_phone_idx;
drop index if exists registrations_email_idx;
drop index if exists registrations_profile_idx;
create unique index registrations_phone_idx on registrations (tournament_id, phone);
create unique index registrations_email_idx on registrations (tournament_id, email) where email <> '';
create unique index registrations_profile_idx on registrations (tournament_id, lower(ch_profile)) where ch_profile <> '';

do $$
declare r record;
begin
  for r in select conrelid::regclass as tbl, conname from pg_constraint where confrelid = 'teams'::regclass and contype = 'f' loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

alter table teams add column tournament_id text references tournaments (id) on delete cascade;
update teams set tournament_id = 'tournament-1';
alter table teams alter column tournament_id set not null;
alter table teams drop constraint teams_pkey;
alter table teams add primary key (tournament_id, id);

alter table matches add column tournament_id text references tournaments (id) on delete cascade;
update matches set tournament_id = 'tournament-1';
alter table matches alter column tournament_id set not null;
create index matches_tournament_idx on matches (tournament_id);

alter table registrations add constraint registrations_team_fk
  foreign key (tournament_id, team_id) references teams (tournament_id, id);
alter table matches add constraint matches_winner_fk
  foreign key (tournament_id, winner_team_id) references teams (tournament_id, id);

alter table updates add column tournament_id text references tournaments (id) on delete cascade;
update updates set tournament_id = 'tournament-1';
alter table updates alter column tournament_id set not null;
create index updates_tournament_idx on updates (tournament_id);

alter table blocks add column tournament_id text references tournaments (id) on delete cascade;
update blocks set tournament_id = 'tournament-1';
alter table blocks alter column tournament_id set not null;
alter table blocks drop constraint blocks_pkey;
alter table blocks add primary key (tournament_id, slot);

alter table media add column tournament_id text references tournaments (id) on delete cascade;
update media set tournament_id = 'tournament-1';
alter table media alter column tournament_id set not null;
create index media_tournament_idx on media (tournament_id);

alter table auctions add column tournament_id text references tournaments (id) on delete cascade;
update auctions set tournament_id = 'tournament-1';
alter table auctions alter column tournament_id set not null;
create index auctions_tournament_idx on auctions (tournament_id);
