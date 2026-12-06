alter table media drop constraint media_kind_check;
alter table media add constraint media_kind_check check (kind in ('gallery', 'sponsor', 'hero', 'logo', 'team1', 'team2'));
