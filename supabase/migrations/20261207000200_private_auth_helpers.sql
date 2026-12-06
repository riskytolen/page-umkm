-- Pindahkan helper auth ke schema privat agar tidak diekspos PostgREST.
-- RLS tetap dapat memanggil helper karena authenticated diberi USAGE + EXECUTE.

create schema if not exists private;

revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  display_name text;
begin
  display_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
  if display_name is null then
    display_name := split_part(coalesce(nullif(trim(new.email), ''), 'Pengguna'), '@', 1);
  end if;

  insert into public.profiles (id, email, full_name, role, is_active)
  values (
    new.id,
    coalesce(nullif(trim(new.email), ''), new.id::text || '@local.invalid'),
    display_name,
    'operator',
    true
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function private.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.is_active = true;
$$;

create or replace function private.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'super_admin'
      and p.is_active = true
  );
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated;
revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.current_app_role() from public, anon;
revoke all on function private.is_super_admin() from public, anon;

grant execute on function private.current_app_role() to authenticated;
grant execute on function private.is_super_admin() to authenticated;
grant execute on function private.set_updated_at() to service_role;
grant execute on function private.handle_new_user() to service_role;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_select_super_admin" on public.profiles;
drop policy if exists "profiles_update_super_admin" on public.profiles;

create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

create policy "profiles_select_super_admin"
on public.profiles
for select
to authenticated
using (private.is_super_admin());

create policy "profiles_update_super_admin"
on public.profiles
for update
to authenticated
using (private.is_super_admin())
with check (private.is_super_admin());

drop function public.current_app_role();
drop function public.is_super_admin();
drop function public.handle_new_user();
drop function public.set_updated_at();
