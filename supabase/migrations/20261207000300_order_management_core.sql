-- Inti operasional Order JAMS: master data, order, audit event, dan pembayaran.
-- Semua penulisan order melalui RPC agar transisi status dan tarif tidak dapat
-- dimanipulasi dari client.

create type public.order_status as enum (
  'Menunggu',
  'Divalidasi',
  'Pickup',
  'Pengantaran',
  'Selesai',
  'Bermasalah',
  'Dibatalkan'
);

create type public.service_type as enum ('Frozen', 'Chilled');
create type public.payment_method as enum ('Transfer', 'QRIS', 'COD');
create type public.payment_status as enum (
  'Belum bayar',
  'Menunggu verifikasi',
  'Lunas',
  'Belum disetor'
);
create type public.driver_status as enum ('Aktif', 'Istirahat', 'Off');
create type public.fit_status as enum ('Lulus', 'Menunggu', 'Tidak lulus', 'Belum');
create type public.p2h_status as enum ('Lulus', 'Perlu perbaikan', 'Belum');
create type public.vehicle_type as enum ('Motor', 'Van', 'Pickup');

create sequence public.order_code_seq start with 1;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'UMKM',
  phone text not null,
  area text not null,
  pickup_address text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customers_name_not_blank check (length(trim(name)) > 0),
  constraint customers_phone_not_blank check (length(trim(phone)) > 0),
  constraint customers_area_not_blank check (length(trim(area)) > 0),
  constraint customers_pickup_not_blank check (length(trim(pickup_address)) > 0)
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  plate text not null unique,
  type public.vehicle_type not null,
  capacity_kg numeric(8, 2) not null check (capacity_kg > 0),
  cold_chain boolean not null default false,
  p2h public.p2h_status not null default 'Belum',
  odometer_km integer not null default 0 check (odometer_km >= 0),
  next_service date,
  note text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicles_plate_not_blank check (length(trim(plate)) > 0)
);

create table public.drivers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  area text not null,
  status public.driver_status not null default 'Aktif',
  fit public.fit_status not null default 'Lulus',
  vehicle_id uuid references public.vehicles (id) on delete set null,
  rating numeric(2, 1) not null default 5.0 check (rating >= 0 and rating <= 5),
  completed_today integer not null default 0 check (completed_today >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint drivers_name_not_blank check (length(trim(name)) > 0),
  constraint drivers_phone_not_blank check (length(trim(phone)) > 0),
  constraint drivers_area_not_blank check (length(trim(area)) > 0)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default (
    'SDD-' || lpad(nextval('public.order_code_seq')::text, 6, '0')
  ),
  customer_id uuid not null references public.customers (id) on delete restrict,
  customer_name text not null,
  pickup_address text not null,
  recipient_name text not null,
  recipient_address text not null,
  recipient_zone text not null,
  distance_km numeric(6, 2) not null check (distance_km > 0 and distance_km <= 20),
  status public.order_status not null default 'Menunggu',
  service public.service_type not null,
  weight_kg numeric(6, 2) not null check (weight_kg >= 1),
  actual_weight_kg numeric(6, 2) check (actual_weight_kg >= 1),
  fare integer not null check (fare >= 15000),
  method public.payment_method not null,
  payment_status public.payment_status not null default 'Belum bayar',
  driver_id uuid references public.drivers (id) on delete restrict,
  vehicle_id uuid references public.vehicles (id) on delete restrict,
  pickup_window text not null,
  notes text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  cancelled_at timestamptz,
  constraint orders_recipient_not_blank check (length(trim(recipient_name)) > 0),
  constraint orders_address_not_blank check (length(trim(recipient_address)) > 0),
  constraint orders_zone_not_blank check (length(trim(recipient_zone)) > 0),
  constraint orders_pickup_window_not_blank check (length(trim(pickup_window)) > 0)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  reference text not null unique,
  amount integer not null check (amount >= 0),
  method public.payment_method not null,
  status public.payment_status not null default 'Belum bayar',
  paid_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  event_type text not null,
  label text not null,
  detail text,
  actor_id uuid references auth.users (id) on delete set null,
  actor_name text not null default 'Sistem',
  created_at timestamptz not null default now()
);

create index orders_status_idx on public.orders (status);
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_customer_idx on public.orders (customer_id);
create index orders_driver_idx on public.orders (driver_id);
create index orders_code_idx on public.orders (code);
create index payments_order_idx on public.payments (order_id);
create index order_events_order_idx on public.order_events (order_id, created_at);
create index drivers_vehicle_idx on public.drivers (vehicle_id);
create index drivers_active_idx on public.drivers (is_active);
create index customers_active_idx on public.customers (is_active);
create index vehicles_active_idx on public.vehicles (is_active);

create trigger customers_set_updated_at
before update on public.customers
for each row execute function private.set_updated_at();

create trigger vehicles_set_updated_at
before update on public.vehicles
for each row execute function private.set_updated_at();

create trigger drivers_set_updated_at
before update on public.drivers
for each row execute function private.set_updated_at();

create trigger orders_set_updated_at
before update on public.orders
for each row execute function private.set_updated_at();

create trigger payments_set_updated_at
before update on public.payments
for each row execute function private.set_updated_at();

create or replace function private.is_operations()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_app_role() in ('super_admin', 'operator');
$$;

create or replace function private.is_payment_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.current_app_role() in ('super_admin', 'finance');
$$;

create or replace function private.require_actor()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  select p.full_name
  into v_name
  from public.profiles p
  where p.id = (select auth.uid())
    and p.is_active = true;

  if v_name is null then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  return v_name;
end;
$$;

revoke all on function private.is_operations() from public, anon;
revoke all on function private.is_payment_manager() from public, anon;
revoke all on function private.require_actor() from public, anon;
grant execute on function private.is_operations() to authenticated;
grant execute on function private.is_payment_manager() to authenticated;

create or replace function public.create_order(
  p_customer_id uuid,
  p_service public.service_type,
  p_weight_kg numeric,
  p_recipient_name text,
  p_recipient_address text,
  p_recipient_zone text,
  p_distance_km numeric,
  p_method public.payment_method,
  p_pickup_window text,
  p_notes text default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor text;
  v_customer public.customers%rowtype;
  v_order public.orders%rowtype;
  v_fare integer;
begin
  if not (select private.is_operations()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  v_actor := (select private.require_actor());

  if p_weight_kg is null or p_weight_kg < 1 then
    raise exception 'Berat minimum 1 kg' using errcode = '22023';
  end if;

  if p_distance_km is null or p_distance_km <= 0 or p_distance_km > 20 then
    raise exception 'Jarak harus 0,1–20 km dari titik jemput' using errcode = '22023';
  end if;

  if length(trim(coalesce(p_recipient_name, ''))) = 0
    or length(trim(coalesce(p_recipient_address, ''))) = 0
    or length(trim(coalesce(p_recipient_zone, ''))) = 0
    or length(trim(coalesce(p_pickup_window, ''))) = 0 then
    raise exception 'Data penerima dan jadwal pickup wajib diisi' using errcode = '22023';
  end if;

  select * into v_customer
  from public.customers
  where id = p_customer_id and is_active = true;

  if not found then
    raise exception 'Customer tidak ditemukan atau nonaktif' using errcode = '22023';
  end if;

  v_fare := greatest(round(greatest(p_weight_kg, 1) * 15000), 15000)::int;

  insert into public.orders (
    customer_id,
    customer_name,
    pickup_address,
    recipient_name,
    recipient_address,
    recipient_zone,
    distance_km,
    service,
    weight_kg,
    fare,
    method,
    payment_status,
    pickup_window,
    notes,
    created_by
  )
  values (
    v_customer.id,
    v_customer.name,
    v_customer.pickup_address,
    trim(p_recipient_name),
    trim(p_recipient_address),
    trim(p_recipient_zone),
    p_distance_km,
    p_service,
    p_weight_kg,
    v_fare,
    p_method,
    'Belum bayar',
    trim(p_pickup_window),
    nullif(trim(coalesce(p_notes, '')), ''),
    (select auth.uid())
  )
  returning * into v_order;

  insert into public.payments (order_id, reference, amount, method, status)
  values (v_order.id, 'PAY-' || v_order.code, v_order.fare, v_order.method, 'Belum bayar');

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'created',
    'Pesanan dibuat',
    'Order diinput manual oleh ' || v_actor,
    (select auth.uid()),
    v_actor
  );

  return v_order;
end;
$$;

create or replace function public.assign_driver(
  p_order_code text,
  p_driver_id uuid
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor text;
  v_order public.orders%rowtype;
  v_driver public.drivers%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_status public.order_status;
  v_detail text;
begin
  if not (select private.is_operations()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  v_actor := (select private.require_actor());

  select * into v_order
  from public.orders
  where code = p_order_code
  for update;

  if not found then
    raise exception 'Order tidak ditemukan' using errcode = '22023';
  end if;

  if v_order.status not in ('Divalidasi', 'Pickup', 'Pengantaran') then
    raise exception 'Validasi order sebelum menugaskan driver' using errcode = '22023';
  end if;

  select * into v_driver
  from public.drivers
  where id = p_driver_id and is_active = true;

  if not found then
    raise exception 'Driver tidak ditemukan atau nonaktif' using errcode = '22023';
  end if;

  if v_driver.status <> 'Aktif' or v_driver.fit <> 'Lulus' then
    raise exception 'Driver harus aktif dan lolos Fit to Work' using errcode = '22023';
  end if;

  if v_driver.vehicle_id is not null then
    select * into v_vehicle
    from public.vehicles
    where id = v_driver.vehicle_id and is_active = true;

    if not found then
      raise exception 'Kendaraan driver tidak tersedia' using errcode = '22023';
    end if;
  end if;

  v_status := case
    when v_order.status = 'Divalidasi' then 'Pickup'::public.order_status
    else v_order.status
  end;

  update public.orders
  set driver_id = v_driver.id,
      vehicle_id = v_driver.vehicle_id,
      status = v_status
  where id = v_order.id
  returning * into v_order;

  v_detail := v_driver.name ||
    case when v_vehicle.plate is not null then ' · ' || v_vehicle.plate else '' end;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'driver_assigned',
    'Driver ditugaskan',
    v_detail,
    (select auth.uid()),
    v_actor
  );

  return v_order;
end;
$$;

create or replace function public.transition_order(
  p_order_code text,
  p_status public.order_status,
  p_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor text;
  v_order public.orders%rowtype;
  v_label text;
  v_detail text;
  v_payment_changed boolean := false;
begin
  if not (select private.is_operations()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  v_actor := (select private.require_actor());

  select * into v_order
  from public.orders
  where code = p_order_code
  for update;

  if not found then
    raise exception 'Order tidak ditemukan' using errcode = '22023';
  end if;

  if p_status = v_order.status then
    raise exception 'Status order sudah sama' using errcode = '22023';
  end if;

  if not (
    (v_order.status = 'Menunggu' and p_status in ('Divalidasi', 'Dibatalkan'))
    or (v_order.status = 'Divalidasi' and p_status in ('Pickup', 'Bermasalah', 'Dibatalkan'))
    or (v_order.status = 'Pickup' and p_status in ('Pengantaran', 'Bermasalah'))
    or (v_order.status = 'Pengantaran' and p_status in ('Selesai', 'Bermasalah'))
  ) then
    raise exception 'Transisi status tidak valid' using errcode = '22023';
  end if;

  if p_status = 'Pickup' and v_order.driver_id is null then
    raise exception 'Tugaskan driver sebelum pickup' using errcode = '22023';
  end if;

  update public.orders
  set status = p_status,
      completed_at = case when p_status = 'Selesai' then now() else completed_at end,
      cancelled_at = case when p_status = 'Dibatalkan' then now() else cancelled_at end,
      payment_status = case
        when p_status = 'Selesai'
          and method = 'COD'
          and payment_status = 'Belum bayar'
        then 'Belum disetor'::public.payment_status
        else payment_status
      end
  where id = v_order.id
  returning * into v_order;

  if p_status = 'Selesai' then
    if v_order.driver_id is not null then
      update public.drivers
      set completed_today = completed_today + 1
      where id = v_order.driver_id;
    end if;

    if v_order.payment_status = 'Belum disetor' then
      update public.payments
      set status = 'Belum disetor'
      where order_id = v_order.id;
      v_payment_changed := true;
    end if;
  end if;

  v_label := case p_status
    when 'Divalidasi' then 'Divalidasi admin'
    when 'Pickup' then 'Siap dijemput driver'
    when 'Pengantaran' then 'Pickup selesai'
    when 'Selesai' then 'Diterima customer'
    when 'Bermasalah' then 'Kendala dilaporkan'
    when 'Dibatalkan' then 'Dibatalkan admin'
    else p_status::text
  end;

  v_detail := coalesce(
    nullif(trim(coalesce(p_note, '')), ''),
    case p_status
      when 'Divalidasi' then 'Tarif, alamat, dan jadwal telah diperiksa'
      when 'Pickup' then 'Driver menuju lokasi pickup'
      when 'Pengantaran' then 'Barang diterima dan dalam perjalanan'
      when 'Selesai' then 'Bukti serah terima telah dicatat'
      when 'Bermasalah' then 'Kendala operasional perlu ditinjau admin'
      when 'Dibatalkan' then 'Order dibatalkan oleh admin'
      else ''
    end
  );

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'status_changed',
    v_label,
    v_detail,
    (select auth.uid()),
    v_actor
  );

  return v_order;
end;
$$;

create or replace function public.verify_payment(p_order_code text)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor text;
  v_order public.orders%rowtype;
  v_payment public.payments%rowtype;
begin
  if not (select private.is_payment_manager()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  v_actor := (select private.require_actor());

  select * into v_order
  from public.orders
  where code = p_order_code
  for update;

  if not found then
    raise exception 'Order tidak ditemukan' using errcode = '22023';
  end if;

  if v_order.status = 'Dibatalkan' then
    raise exception 'Order yang dibatalkan tidak dapat dibayar' using errcode = '22023';
  end if;

  update public.payments
  set status = 'Lunas',
      paid_at = coalesce(paid_at, now()),
      verified_at = now(),
      verified_by = (select auth.uid())
  where order_id = v_order.id
  returning * into v_payment;

  if not found then
    raise exception 'Pembayaran tidak ditemukan' using errcode = '22023';
  end if;

  update public.orders
  set payment_status = 'Lunas'
  where id = v_order.id;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'payment_verified',
    'Pembayaran diverifikasi',
    'Pembayaran ' || v_payment.reference || ' telah lunas',
    (select auth.uid()),
    v_actor
  );

  return v_payment;
end;
$$;

create or replace function public.settle_cash(p_order_code text)
returns public.payments
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor text;
  v_order public.orders%rowtype;
  v_payment public.payments%rowtype;
begin
  if not (select private.is_payment_manager()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  v_actor := (select private.require_actor());

  select * into v_order
  from public.orders
  where code = p_order_code
  for update;

  if not found then
    raise exception 'Order tidak ditemukan' using errcode = '22023';
  end if;

  if v_order.method <> 'COD' then
    raise exception 'Order ini bukan pembayaran COD' using errcode = '22023';
  end if;

  update public.payments
  set status = 'Lunas',
      paid_at = coalesce(paid_at, now()),
      verified_at = now(),
      verified_by = (select auth.uid())
  where order_id = v_order.id
  returning * into v_payment;

  if not found then
    raise exception 'Pembayaran tidak ditemukan' using errcode = '22023';
  end if;

  update public.orders
  set payment_status = 'Lunas'
  where id = v_order.id;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'cash_settled',
    'Setoran COD diterima',
    'Setoran ' || v_payment.reference || ' telah diterima',
    (select auth.uid()),
    v_actor
  );

  return v_payment;
end;
$$;

alter table public.customers enable row level security;
alter table public.vehicles enable row level security;
alter table public.drivers enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.order_events enable row level security;

create policy "customers_select_authenticated"
on public.customers for select to authenticated
using (true);

create policy "customers_insert_operations"
on public.customers for insert to authenticated
with check ((select private.is_operations()));

create policy "customers_update_operations"
on public.customers for update to authenticated
using ((select private.is_operations()))
with check ((select private.is_operations()));

create policy "vehicles_select_authenticated"
on public.vehicles for select to authenticated
using (true);

create policy "vehicles_insert_operations"
on public.vehicles for insert to authenticated
with check ((select private.is_operations()));

create policy "vehicles_update_operations"
on public.vehicles for update to authenticated
using ((select private.is_operations()))
with check ((select private.is_operations()));

create policy "drivers_select_authenticated"
on public.drivers for select to authenticated
using (true);

create policy "drivers_insert_operations"
on public.drivers for insert to authenticated
with check ((select private.is_operations()));

create policy "drivers_update_operations"
on public.drivers for update to authenticated
using ((select private.is_operations()))
with check ((select private.is_operations()));

create policy "orders_select_authenticated"
on public.orders for select to authenticated
using (true);

create policy "payments_select_authenticated"
on public.payments for select to authenticated
using (true);

create policy "order_events_select_authenticated"
on public.order_events for select to authenticated
using (true);

revoke all on public.customers from anon;
revoke all on public.vehicles from anon;
revoke all on public.drivers from anon;
revoke all on public.orders from anon;
revoke all on public.payments from anon;
revoke all on public.order_events from anon;

revoke all on public.customers from authenticated;
revoke all on public.vehicles from authenticated;
revoke all on public.drivers from authenticated;
revoke all on public.orders from authenticated;
revoke all on public.payments from authenticated;
revoke all on public.order_events from authenticated;

grant select on public.customers, public.vehicles, public.drivers,
  public.orders, public.payments, public.order_events to authenticated;

grant insert, update on public.customers, public.vehicles, public.drivers
  to authenticated;

grant all on public.customers, public.vehicles, public.drivers,
  public.orders, public.payments, public.order_events to service_role;
grant usage, select on sequence public.order_code_seq to service_role;

do $$
declare
  v_signature regprocedure;
begin
  for v_signature in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in (
        'create_order',
        'assign_driver',
        'transition_order',
        'verify_payment',
        'settle_cash'
      )
  loop
    execute format('revoke all on function %s from public, anon, authenticated', v_signature);
    execute format('grant execute on function %s to authenticated', v_signature);
  end loop;
end
$$;
