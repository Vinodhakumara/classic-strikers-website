create table player_photos (
  registration_id text primary key references registrations(id) on delete cascade,
  mime text not null,
  data bytea not null,
  updated_at timestamptz not null default now()
);

update blocks
  set body = replace(body, 'Your role, batting details', 'Your photo, role, batting details')
  where slot = 'register_note' and body like '%Your role, batting details%';
