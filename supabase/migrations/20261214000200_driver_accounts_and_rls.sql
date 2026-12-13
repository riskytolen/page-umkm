-- Akun driver, audit tindakan Super Admin, dan pembatasan RLS untuk aplikasi driver.
-- Migrasi ini bergantung pada 20261214000100_add_driver_app_role.sql.

alter table public.profiles
  add column if not exists must_change_password boolean not null default false,
  add column if not exists disabled_at timestamptz,
  add column if not exists last_seen_at timestamptz;

alter table public.drivers
  add column if not exists auth_user_id uuid references auth.users (id) on delete set null,
  add column if not exists archived_at timestamptz;

create unique index if not exists drivers_auth_user_unique_idx
  on public.drivers (auth_user_id)
  where auth_user_id is not null;

create index if not exists drivers_archive_idx
  on public.drivers (is_active, archived_at);

create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  actor_name text not null,
  action text not null,
  target_type text not null,
  target_id text,
  previous_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_created_idx
  on public.admin_audit_logs (created_at desc);

create index if not exists admin_audit_logs_target_idx
  on public.admin_audit_logs (target_type, target_id, created_at desc);

comment on table public.admin_audit_logs is
  'Jejak tindakan administratif sensitif, termasuk pengelolaan akun driver.';

-- Driver hanya boleh melihat data yang berhubungan dengan penugasannya sendiri.
create or replace function private.current_driver_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.id
  from public.drivers d
  where d.auth_user_id = (select auth.uid())
    and d.is_active = true
    and d.archived_at is null
  limit 1;
$$;

create or replace function private.is_admin_role()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_app_role() in ('super_admin', 'operator', 'finance');
$$;

revoke all on function private.current_driver_id() from public, anon;
revoke all on function private.is_admin_role() from public, anon;
grant execute on function private.current_driver_id() to authenticated;
grant execute on function private.is_admin_role() to authenticated;

-- Role driver hanya dapat dibuat oleh server dengan service role. Metadata yang
-- tidak dikenal tetap jatuh ke operator agar signup biasa tidak bisa menjadi admin.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  display_name text;
  requested_role text;
  profile_role public.app_role := 'operator';
begin
  display_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
  if display_name is null then
    display_name := split_part(coalesce(nullif(trim(new.email), ''), 'Pengguna'), '@', 1);
  end if;

  requested_role := lower(coalesce(new.raw_user_meta_data ->> 'role', ''));
  if requested_role = 'driver' then
    profile_role := 'driver';
  end if;

  insert into public.profiles (
    id,
    email,
    full_name,
    role,
    is_active,
    must_change_password
  )
  values (
    new.id,
    coalesce(nullif(trim(new.email), ''), new.id::text || '@local.invalid'),
    display_name,
    profile_role,
    true,
    profile_role = 'driver'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;
grant execute on function private.handle_new_user() to service_role;

-- Ganti policy lama yang membuka seluruh data ke semua user authenticated.
drop policy if exists "customers_select_authenticated" on public.customers;
drop policy if exists "vehicles_select_authenticated" on public.vehicles;
drop policy if exists "drivers_select_authenticated" on public.drivers;
drop policy if exists "orders_select_authenticated" on public.orders;
drop policy if exists "payments_select_authenticated" on public.payments;
drop policy if exists "order_events_select_authenticated" on public.order_events;

create policy "customers_select_admin"
on public.customers for select to authenticated
using ((select private.is_admin_role()));

create policy "customers_select_assigned_driver"
on public.customers for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    join public.drivers d on d.id = o.driver_id
    where o.customer_id = customers.id
      and d.auth_user_id = (select auth.uid())
  )
);

create policy "vehicles_select_admin"
on public.vehicles for select to authenticated
using ((select private.is_admin_role()));

create policy "vehicles_select_driver"
on public.vehicles for select to authenticated
using (
  exists (
    select 1
    from public.drivers d
    where d.vehicle_id = vehicles.id
      and d.auth_user_id = (select auth.uid())
      and d.is_active = true
      and d.archived_at is null
  )
);

create policy "drivers_select_admin"
on public.drivers for select to authenticated
using ((select private.is_admin_role()));

create policy "drivers_select_self"
on public.drivers for select to authenticated
using (
  auth_user_id = (select auth.uid())
  and is_active = true
  and archived_at is null
);

create policy "orders_select_admin"
on public.orders for select to authenticated
using ((select private.is_admin_role()));

create policy "orders_select_driver"
on public.orders for select to authenticated
using (
  exists (
    select 1
    from public.drivers d
    where d.id = orders.driver_id
      and d.auth_user_id = (select auth.uid())
      and d.is_active = true
      and d.archived_at is null
  )
);

create policy "payments_select_admin"
on public.payments for select to authenticated
using ((select private.is_admin_role()));

create policy "payments_select_driver"
on public.payments for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    join public.drivers d on d.id = o.driver_id
    where o.id = payments.order_id
      and d.auth_user_id = (select auth.uid())
      and d.is_active = true
      and d.archived_at is null
  )
);

create policy "order_events_select_admin"
on public.order_events for select to authenticated
using ((select private.is_admin_role()));

create policy "order_events_select_driver"
on public.order_events for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    join public.drivers d on d.id = o.driver_id
    where o.id = order_events.order_id
      and d.auth_user_id = (select auth.uid())
      and d.is_active = true
      and d.archived_at is null
  )
);

alter table public.admin_audit_logs enable row level security;

create policy "admin_audit_logs_select_super_admin"
on public.admin_audit_logs for select to authenticated
using ((select private.is_super_admin()));

revoke all on public.admin_audit_logs from anon, authenticated;
grant select on public.admin_audit_logs to authenticated;
grant all on public.admin_audit_logs to service_role;
grant usage, select on sequence public.admin_audit_logs_id_seq to service_role;
