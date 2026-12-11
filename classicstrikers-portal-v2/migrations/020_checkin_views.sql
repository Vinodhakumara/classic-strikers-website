alter table registrations add column checked_in boolean not null default false;

create table page_views (
  day date not null,
  path text not null,
  hits int not null default 0,
  primary key (day, path)
);
