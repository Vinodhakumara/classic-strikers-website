create table csp_entries (
  id bigserial primary key,
  phone text not null,
  amount int not null check (amount <> 0),
  kind text not null check (kind in ('used', 'cleared', 'added')),
  note text not null default '',
  tournament_id text references tournaments (id) on delete set null,
  created_at timestamptz not null default now()
);
create index csp_entries_phone_idx on csp_entries (phone);
