create table social_videos (
  post_id text primary key references social_posts (id) on delete cascade,
  mime text not null,
  data bytea not null
);
