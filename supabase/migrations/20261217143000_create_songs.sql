create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  lyrics text not null check (char_length(trim(lyrics)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.songs enable row level security;

grant select on public.songs to anon, authenticated;
grant insert, update, delete on public.songs to authenticated;

drop policy if exists "Anyone can read songs" on public.songs;
create policy "Anyone can read songs"
  on public.songs for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated admins can add songs" on public.songs;
create policy "Authenticated admins can add songs"
  on public.songs for insert
  to authenticated
  with check (auth.uid() is not null);

drop policy if exists "Authenticated admins can update songs" on public.songs;
create policy "Authenticated admins can update songs"
  on public.songs for update
  to authenticated
  using (auth.uid() is not null)
  with check (auth.uid() is not null);

drop policy if exists "Authenticated admins can delete songs" on public.songs;
create policy "Authenticated admins can delete songs"
  on public.songs for delete
  to authenticated
  using (auth.uid() is not null);

create or replace function public.set_song_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_song_updated_at on public.songs;
create trigger set_song_updated_at
  before update on public.songs
  for each row
  execute function public.set_song_updated_at();
