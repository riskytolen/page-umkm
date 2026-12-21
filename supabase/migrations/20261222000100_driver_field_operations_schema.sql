-- Pemeriksaan lapangan, bukti pengiriman, suhu, dan penerimaan uang driver.
-- Semua data operasional baru hanya ditulis melalui RPC di migrasi berikutnya.

create type public.temperature_stage as enum ('awal', 'tiba');
create type public.temperature_decision as enum ('Lanjut', 'Tolak');
create type public.order_proof_type as enum ('pickup', 'dropoff');

alter table public.orders
  add column if not exists cod_collection_point text not null default 'Drop-off';

alter table public.orders
  drop constraint if exists orders_cod_collection_point_check;

alter table public.orders
  add constraint orders_cod_collection_point_check
  check (cod_collection_point in ('Pickup', 'Drop-off'));

create table if not exists public.temperature_thresholds (
  id uuid primary key default gen_random_uuid(),
  service public.service_type not null,
  min_c numeric(5, 2) not null,
  max_c numeric(5, 2) not null,
  effective_from timestamptz not null default now(),
  effective_to timestamptz,
  note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint temperature_thresholds_range check (min_c < max_c),
  constraint temperature_thresholds_effective check (
    effective_to is null or effective_to >= effective_from
  ),
  constraint temperature_thresholds_note_length check (
    note is null or length(trim(note)) <= 500
  )
);

create unique index if not exists temperature_thresholds_active_idx
  on public.temperature_thresholds (service)
  where effective_to is null;

create index if not exists temperature_thresholds_service_idx
  on public.temperature_thresholds (service, effective_from desc);

create table if not exists public.p2h_checklist_items (
  id uuid primary key default gen_random_uuid(),
  version integer not null default 1,
  code text not null,
  label text not null,
  vehicle_types text[] not null default array['Motor', 'Van', 'Pickup'],
  cold_chain_only boolean not null default false,
  critical boolean not null default false,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (version, code),
  constraint p2h_checklist_code_not_blank check (length(trim(code)) > 0),
  constraint p2h_checklist_label_not_blank check (length(trim(label)) > 0)
);

insert into public.p2h_checklist_items
  (version, code, label, vehicle_types, cold_chain_only, critical, sort_order)
values
  (1, 'brakes', 'Rem utama dan rem parkir berfungsi normal', array['Motor', 'Van', 'Pickup'], false, true, 10),
  (1, 'tires', 'Kondisi dan tekanan ban serta roda aman', array['Motor', 'Van', 'Pickup'], false, true, 20),
  (1, 'lights', 'Lampu utama, lampu rem, dan sein berfungsi', array['Motor', 'Van', 'Pickup'], false, true, 30),
  (1, 'visibility', 'Kemudi, kaca, dan spion mendukung visibilitas', array['Motor', 'Van', 'Pickup'], false, true, 40),
  (1, 'cooling_box', 'Box pendingin menyala, pintu rapat, dan seal layak', array['Motor', 'Van', 'Pickup'], true, true, 50),
  (1, 'thermometer', 'Termometer tersedia dan dapat dibaca', array['Motor', 'Van', 'Pickup'], true, true, 60),
  (1, 'cleanliness', 'Box bersih, tidak ada kontaminasi atau kebocoran', array['Motor', 'Van', 'Pickup'], true, true, 70),
  (1, 'support', 'Klakson, wiper, dokumen, dan perlengkapan darurat memadai', array['Motor', 'Van', 'Pickup'], false, false, 80)
on conflict (version, code) do nothing;

create table if not exists public.fit_to_work_checks (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers (id) on delete restrict,
  operational_date date not null,
  checked_at timestamptz not null default now(),
  answers jsonb not null,
  passed boolean not null,
  note text,
  form_version integer not null default 1,
  created_by uuid references auth.users (id) on delete set null,
  constraint fit_to_work_answers_object check (jsonb_typeof(answers) = 'object'),
  constraint fit_to_work_note_length check (note is null or length(trim(note)) <= 500)
);

create index if not exists fit_to_work_driver_date_idx
  on public.fit_to_work_checks (driver_id, operational_date desc, checked_at desc);

create table if not exists public.p2h_checks (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers (id) on delete restrict,
  vehicle_id uuid not null references public.vehicles (id) on delete restrict,
  operational_date date not null,
  checked_at timestamptz not null default now(),
  odometer_km integer not null default 0 check (odometer_km >= 0),
  items jsonb not null,
  overall_photo_path text,
  note text,
  blocked boolean not null default false,
  has_findings boolean not null default false,
  checklist_version integer not null default 1,
  created_by uuid references auth.users (id) on delete set null,
  constraint p2h_checks_items_array check (jsonb_typeof(items) = 'array'),
  constraint p2h_checks_note_length check (note is null or length(trim(note)) <= 500)
);

create index if not exists p2h_checks_driver_date_idx
  on public.p2h_checks (driver_id, operational_date desc, checked_at desc);

create index if not exists p2h_checks_vehicle_date_idx
  on public.p2h_checks (vehicle_id, operational_date desc, checked_at desc);

create table if not exists public.temperature_readings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  driver_id uuid not null references public.drivers (id) on delete restrict,
  stage public.temperature_stage not null,
  temp_c numeric(5, 2) not null,
  photo_path text not null,
  threshold_id uuid not null references public.temperature_thresholds (id) on delete restrict,
  min_c numeric(5, 2) not null,
  max_c numeric(5, 2) not null,
  is_deviation boolean not null,
  decision public.temperature_decision,
  decision_note text,
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  checked_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  unique (order_id, stage),
  constraint temperature_readings_photo_not_blank check (length(trim(photo_path)) > 0),
  constraint temperature_readings_range check (min_c < max_c),
  constraint temperature_readings_decision_complete check (
    decision is null
    or (
      is_deviation = true
      and decided_at is not null
      and length(trim(coalesce(decision_note, ''))) > 0
    )
  )
);

create index if not exists temperature_readings_order_idx
  on public.temperature_readings (order_id, checked_at desc);

create index if not exists temperature_readings_driver_idx
  on public.temperature_readings (driver_id, checked_at desc);

create table if not exists public.order_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  driver_id uuid not null references public.drivers (id) on delete restrict,
  proof_type public.order_proof_type not null,
  photo_path text not null,
  actual_weight_kg numeric(6, 2),
  recipient_name text,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  unique (order_id, proof_type),
  constraint order_proofs_photo_not_blank check (length(trim(photo_path)) > 0),
  constraint order_proofs_weight check (
    actual_weight_kg is null or actual_weight_kg > 0
  ),
  constraint order_proofs_pickup_details check (
    proof_type <> 'pickup' or actual_weight_kg is not null
  ),
  constraint order_proofs_dropoff_details check (
    proof_type <> 'dropoff'
    or length(trim(coalesce(recipient_name, ''))) > 0
  ),
  constraint order_proofs_note_length check (
    note is null or length(trim(note)) <= 1000
  )
);

create index if not exists order_proofs_order_idx
  on public.order_proofs (order_id, created_at desc);

create table if not exists public.driver_cash_receipts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  driver_id uuid not null references public.drivers (id) on delete restrict,
  amount integer not null check (amount > 0),
  method public.payment_method not null default 'COD' check (method = 'COD'),
  collection_point text not null check (collection_point in ('Pickup', 'Drop-off')),
  note text,
  received_at timestamptz not null default now(),
  reconciled_at timestamptz,
  reconciled_by uuid references auth.users (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  constraint driver_cash_receipts_note_length check (
    note is null or length(trim(note)) <= 500
  )
);

create index if not exists driver_cash_receipts_driver_idx
  on public.driver_cash_receipts (driver_id, received_at desc);

-- RLS: driver hanya membaca data miliknya; admin membaca data operasional.
alter table public.temperature_thresholds enable row level security;
alter table public.p2h_checklist_items enable row level security;
alter table public.fit_to_work_checks enable row level security;
alter table public.p2h_checks enable row level security;
alter table public.temperature_readings enable row level security;
alter table public.order_proofs enable row level security;
alter table public.driver_cash_receipts enable row level security;

create policy "temperature_thresholds_select_admin"
on public.temperature_thresholds for select to authenticated
using ((select private.is_admin_role()));

create policy "temperature_thresholds_select_active_driver"
on public.temperature_thresholds for select to authenticated
using (
  effective_to is null
  and (select private.current_driver_id()) is not null
);

create policy "p2h_checklist_select_authenticated"
on public.p2h_checklist_items for select to authenticated
using (
  active = true
  or (select private.is_admin_role())
);

create policy "fit_to_work_select_admin"
on public.fit_to_work_checks for select to authenticated
using ((select private.is_admin_role()));

create policy "fit_to_work_select_self"
on public.fit_to_work_checks for select to authenticated
using (driver_id = (select private.current_driver_id()));

create policy "p2h_checks_select_admin"
on public.p2h_checks for select to authenticated
using ((select private.is_admin_role()));

create policy "p2h_checks_select_self"
on public.p2h_checks for select to authenticated
using (driver_id = (select private.current_driver_id()));

create policy "temperature_readings_select_admin"
on public.temperature_readings for select to authenticated
using ((select private.is_admin_role()));

create policy "temperature_readings_select_self"
on public.temperature_readings for select to authenticated
using (driver_id = (select private.current_driver_id()));

create policy "order_proofs_select_admin"
on public.order_proofs for select to authenticated
using ((select private.is_admin_role()));

create policy "order_proofs_select_self"
on public.order_proofs for select to authenticated
using (driver_id = (select private.current_driver_id()));

create policy "driver_cash_receipts_select_admin"
on public.driver_cash_receipts for select to authenticated
using ((select private.is_admin_role()));

create policy "driver_cash_receipts_select_self"
on public.driver_cash_receipts for select to authenticated
using (driver_id = (select private.current_driver_id()));

revoke all on public.temperature_thresholds from anon, authenticated;
revoke all on public.p2h_checklist_items from anon, authenticated;
revoke all on public.fit_to_work_checks from anon, authenticated;
revoke all on public.p2h_checks from anon, authenticated;
revoke all on public.temperature_readings from anon, authenticated;
revoke all on public.order_proofs from anon, authenticated;
revoke all on public.driver_cash_receipts from anon, authenticated;

grant select on public.temperature_thresholds to authenticated;
grant select on public.p2h_checklist_items to authenticated;
grant select on public.fit_to_work_checks to authenticated;
grant select on public.p2h_checks to authenticated;
grant select on public.temperature_readings to authenticated;
grant select on public.order_proofs to authenticated;
grant select on public.driver_cash_receipts to authenticated;

grant all on public.temperature_thresholds to service_role;
grant all on public.p2h_checklist_items to service_role;
grant all on public.fit_to_work_checks to service_role;
grant all on public.p2h_checks to service_role;
grant all on public.temperature_readings to service_role;
grant all on public.order_proofs to service_role;
grant all on public.driver_cash_receipts to service_role;

-- Bukti foto disimpan privat. Path:
-- orders/<kode order>/<file> untuk bukti order/suhu
-- p2h/<driver_id>/<file> untuk foto P2H
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'jams-evidence',
  'jams-evidence',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "jams_evidence_select" on storage.objects;
create policy "jams_evidence_select"
on storage.objects for select to authenticated
using (
  bucket_id = 'jams-evidence'
  and (
    (select private.is_admin_role())
    or (
      (storage.foldername(name))[1] = 'orders'
      and exists (
        select 1
        from public.orders o
        join public.drivers d on d.id = o.driver_id
        where o.code = (storage.foldername(name))[2]
          and d.auth_user_id = (select auth.uid())
          and d.is_active = true
          and d.archived_at is null
      )
    )
    or (
      (storage.foldername(name))[1] = 'p2h'
      and (storage.foldername(name))[2] = (select private.current_driver_id())::text
    )
  )
);

drop policy if exists "jams_evidence_insert_driver" on storage.objects;
create policy "jams_evidence_insert_driver"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'jams-evidence'
  and (
    (
      (storage.foldername(name))[1] = 'orders'
      and exists (
        select 1
        from public.orders o
        join public.drivers d on d.id = o.driver_id
        where o.code = (storage.foldername(name))[2]
          and d.auth_user_id = (select auth.uid())
          and d.is_active = true
          and d.archived_at is null
      )
    )
    or (
      (storage.foldername(name))[1] = 'p2h'
      and (storage.foldername(name))[2] = (select private.current_driver_id())::text
    )
  )
);
