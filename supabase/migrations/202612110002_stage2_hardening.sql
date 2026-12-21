-- Stage 4.1 hardening fixes for Stage 2.

-- Identity columns may be updated, but XP must not be directly writable.
revoke update on table public.profiles from anon, authenticated;
grant update(display_name, avatar_url) on table public.profiles to authenticated;

drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- Keep updated_at values current for mutable records.
create or replace function public.set_updated_at()
returns trigger language plpgsql security invoker set search_path=public as $$
begin
  new.updated_at = now();
  return new;
end $$;

do $$
declare table_name text;
begin
  foreach table_name in array array['profiles','courses','daily_lessons','user_lesson_progress','user_vocabulary_progress','study_streaks'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', table_name);
  end loop;
end $$;

-- No anonymous or PUBLIC execution. Authenticated users may call only these server-validated entry points.
revoke all on function public.get_user_progress(uuid) from public, anon;
revoke all on function public.submit_assessment(integer, text, jsonb) from public, anon;
grant execute on function public.get_user_progress(uuid) to authenticated;
grant execute on function public.submit_assessment(integer, text, jsonb) to authenticated;
