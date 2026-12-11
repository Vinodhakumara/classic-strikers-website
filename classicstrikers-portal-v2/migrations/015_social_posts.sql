create table social_posts (
  id text primary key,
  kind text not null check (kind in ('reel', 'post')),
  code text not null,
  caption text not null default '',
  mime text not null,
  cover bytea not null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index social_posts_created_idx on social_posts (created_at desc);
