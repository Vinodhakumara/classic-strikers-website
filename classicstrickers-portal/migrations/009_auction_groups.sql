create table auction_groups (
  id text primary key,
  tournament_id text not null references tournaments (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index auction_groups_tournament_idx on auction_groups (tournament_id, sort);

alter table registrations add column group_id text references auction_groups (id) on delete set null;
create index registrations_group_idx on registrations (group_id);

insert into auction_groups (id, tournament_id, name, sort)
select gen_random_uuid()::text, t.id, 'Group ' || g.letter, g.n
from tournaments t
cross join (values (1, 'A'), (2, 'B'), (3, 'C'), (4, 'D')) as g (n, letter);
