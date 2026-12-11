create table polls (
  id text primary key,
  tournament_id text not null references tournaments (id) on delete cascade,
  question text not null,
  options jsonb not null,
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create index polls_tournament_idx on polls (tournament_id, created_at desc);

create table poll_votes (
  poll_id text not null references polls (id) on delete cascade,
  voter text not null,
  choice int not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, voter)
);
