alter table matches add column live boolean not null default false;
alter table matches add column live_overs int not null default 0;
alter table matches add column live_wickets int not null default 10;
alter table matches add column live_first_team int not null default 1;
alter table matches add column live_innings int not null default 1;

create table live_balls (
  id bigserial primary key,
  match_id text not null references matches (id) on delete cascade,
  innings int not null check (innings in (1, 2)),
  runs int not null default 0 check (runs between 0 and 7),
  extra text not null default '' check (extra in ('', 'wd', 'nb', 'b', 'lb')),
  wicket boolean not null default false,
  created_at timestamptz not null default now()
);
create index live_balls_match_idx on live_balls (match_id, innings, id);
