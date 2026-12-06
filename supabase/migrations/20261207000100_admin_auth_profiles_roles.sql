-- Profil admin, role, dan RLS untuk panel JAMS.
-- Jalankan melalui Supabase CLI atau SQL Editor.

create type public.app_role as enum ('super_admin', 'operator', 'finance');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null,
  role public.app_role not null default 'operator',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_not_blank check (length(trim(email)) > 0),
  constraint profiles_full_name_not_blank check (length(trim(full_name)) > 0)
);

comment on table public.profiles is
  'Profil admin JAMS. Satu baris per auth.users, berisi role dan status aktif.';

create index profiles_role_idx on public.profiles (role);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Setiap user Auth baru otomatis mendapat profil Operator yang bisa diubah Super Admin.
create or replace function public.handle_new_user()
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

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Helper role aktif. SECURITY DEFINER agar tidak rekursif terhadap RLS profiles.
create or replace function public.current_app_role()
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

create or replace function public.is_super_admin()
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

alter table public.profiles enable row level security;

create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (id = (select auth.uid()));

create policy "profiles_select_super_admin"
on public.profiles
for select
to authenticated
using (public.is_super_admin());

create policy "profiles_update_super_admin"
on public.profiles
for update
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

revoke all on public.profiles from anon;
revoke all on public.profiles from authenticated;
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;

revoke all on function public.set_updated_at() from public;
revoke all on function public.handle_new_user() from public;
revoke all on function public.current_app_role() from public;
revoke all on function public.is_super_admin() from public;

grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_super_admin() to authenticated;

grant usage on type public.app_role to authenticated, service_role;

-- Helper internal Supabase tidak perlu diekspos melalui PostgREST.
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'rls_auto_enable'
  ) then
    execute 'revoke all on function public.rls_auto_enable() from public, anon, authenticated';
  end if;
end
$$;
