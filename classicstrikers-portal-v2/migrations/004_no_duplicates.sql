update registrations set email = lower(email) where email <> lower(email);

do $$
begin
  create unique index registrations_email_idx on registrations (email) where email <> '';
exception when unique_violation then
  raise notice 'duplicate emails already exist; unique index on email skipped';
end $$;

do $$
begin
  create unique index registrations_profile_idx on registrations (lower(ch_profile)) where ch_profile <> '';
exception when unique_violation then
  raise notice 'duplicate CricHeroes profiles already exist; unique index skipped';
end $$;

update settings set value = 'true' where key = 'roster_public' and value = 'false';
