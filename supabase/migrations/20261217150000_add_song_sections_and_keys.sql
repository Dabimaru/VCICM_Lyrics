alter table public.songs
  add column if not exists song_key text not null default 'C',
  add column if not exists sections jsonb not null default '[]'::jsonb;

update public.songs
set sections = jsonb_build_array(
  jsonb_build_object(
    'id', gen_random_uuid()::text,
    'type', 'Verse 1',
    'chords', '',
    'lyrics', lyrics
  )
)
where sections = '[]'::jsonb
  and char_length(trim(lyrics)) > 0;
