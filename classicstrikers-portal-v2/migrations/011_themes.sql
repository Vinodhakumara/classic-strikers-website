alter table media drop constraint media_kind_check;
alter table media add constraint media_kind_check check (kind in ('gallery', 'sponsor', 'hero', 'logo'));

update settings set value = '500' where key = 'base_price' and value = '50';
update tournament_settings set value = '500' where key = 'base_price' and value = '50';
