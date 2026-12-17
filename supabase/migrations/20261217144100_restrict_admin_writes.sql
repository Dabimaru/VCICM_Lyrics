revoke insert, update, delete on public.songs from public, anon;

drop policy if exists "Authenticated admins can add songs" on public.songs;
create policy "Only the configured admin can add songs"
  on public.songs for insert
  to authenticated
  with check (auth.jwt() ->> 'email' = 'admin122026@vcicm-lyrics.invalid');

drop policy if exists "Authenticated admins can update songs" on public.songs;
create policy "Only the configured admin can update songs"
  on public.songs for update
  to authenticated
  using (auth.jwt() ->> 'email' = 'admin122026@vcicm-lyrics.invalid')
  with check (auth.jwt() ->> 'email' = 'admin122026@vcicm-lyrics.invalid');

drop policy if exists "Authenticated admins can delete songs" on public.songs;
create policy "Only the configured admin can delete songs"
  on public.songs for delete
  to authenticated
  using (auth.jwt() ->> 'email' = 'admin122026@vcicm-lyrics.invalid');
