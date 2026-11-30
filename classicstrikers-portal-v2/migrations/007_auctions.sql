create table auctions (
  id text primary key,
  name text not null check (char_length(name) between 2 and 60),
  block_player text references registrations (id) on delete set null,
  block_bid int not null default 0,
  timer_end bigint not null default 0,
  created_at timestamptz not null default now()
);

insert into auctions (id, name, block_player, block_bid, timer_end)
select 'auction-1', 'Auction 1',
  (select id from registrations where id = (select value from settings where key = 'block_player')),
  coalesce((select nullif(value, '')::int from settings where key = 'block_bid'), 0),
  coalesce((select nullif(value, '')::bigint from settings where key = 'block_timer_end'), 0);

insert into settings (key, value) values ('live_auction', 'auction-1')
  on conflict (key) do update set value = excluded.value;

alter table registrations add column auction_id text references auctions (id) on delete set null;
alter table auction_bids add column auction_id text references auctions (id) on delete cascade;

update registrations set auction_id = 'auction-1' where status = 'sold';
update auction_bids set auction_id = 'auction-1';

create index auction_bids_auction_idx on auction_bids (auction_id, id desc);
