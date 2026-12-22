-- Penyelarasan alur lapangan: penugasan hanya untuk driver yang siap,
-- catatan COD wajib sebelum pickup/drop-off sesuai titik penagihan,
-- rekonsiliasi Finance tidak melewati catatan penerimaan, serta pemulihan
-- order bermasalah dengan alasan peninjauan.

alter table public.drivers
  alter column fit set default 'Belum';

alter table public.orders
  add column if not exists legacy_cod_settlement boolean not null default false;

update public.orders o
set legacy_cod_settlement = true
where o.method = 'COD'
  and o.status = 'Selesai'
  and not exists (
    select 1 from public.driver_cash_receipts r where r.order_id = o.id
  );

-- Status Fit to Work dan P2H tidak boleh diubah langsung oleh role authenticated.
create or replace function private.guard_driver_fit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' and new.fit <> 'Belum'::public.fit_status then
      raise exception 'Status Fit to Work hanya dapat diisi melalui pemeriksaan driver'
        using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and new.fit is distinct from old.fit then
      raise exception 'Status Fit to Work hanya dapat diubah melalui pemeriksaan driver'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create or replace function private.guard_vehicle_p2h()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' and new.p2h <> 'Belum'::public.p2h_status then
      raise exception 'Status P2H hanya dapat diisi melalui checklist driver'
        using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and new.p2h is distinct from old.p2h then
      raise exception 'Status P2H hanya dapat diubah melalui checklist driver'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists drivers_guard_fit on public.drivers;
create trigger drivers_guard_fit
before insert or update on public.drivers
for each row execute function private.guard_driver_fit();

drop trigger if exists vehicles_guard_p2h on public.vehicles;
create trigger vehicles_guard_p2h
before insert or update on public.vehicles
for each row execute function private.guard_vehicle_p2h();

revoke all on function private.guard_driver_fit() from public, anon, authenticated;
revoke all on function private.guard_vehicle_p2h() from public, anon, authenticated;

create or replace function private.driver_assignment_problem(p_driver_id uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_driver public.drivers%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_fit public.fit_to_work_checks%rowtype;
  v_p2h public.p2h_checks%rowtype;
  v_today date := private.jakarta_today();
begin
  select * into v_driver
  from public.drivers d
  where d.id = p_driver_id
    and d.is_active = true
    and d.archived_at is null;

  if not found then
    return 'Driver tidak ditemukan atau nonaktif';
  end if;

  if v_driver.status <> 'Aktif' then
    return 'Driver tidak berstatus aktif';
  end if;

  select * into v_fit
  from public.fit_to_work_checks c
  where c.driver_id = v_driver.id
    and c.operational_date = v_today
  order by c.checked_at desc
  limit 1;

  if not found or not v_fit.passed then
    return 'Driver belum lulus Fit to Work hari ini';
  end if;

  if v_driver.vehicle_id is null then
    return 'Kendaraan driver belum diatur admin';
  end if;

  select * into v_vehicle
  from public.vehicles v
  where v.id = v_driver.vehicle_id
    and v.is_active = true;

  if not found then
    return 'Kendaraan driver tidak tersedia';
  end if;

  if not v_vehicle.cold_chain then
    return 'Kendaraan driver belum memiliki box cold chain';
  end if;

  select * into v_p2h
  from public.p2h_checks c
  where c.driver_id = v_driver.id
    and c.vehicle_id = v_vehicle.id
    and c.operational_date = v_today
  order by c.checked_at desc
  limit 1;

  if not found then
    return 'P2H kendaraan hari ini belum diperiksa';
  end if;

  if v_p2h.blocked then
    return 'P2H kendaraan hari ini belum lulus';
  end if;

  return null;
end;
$$;

revoke all on function private.driver_assignment_problem(uuid) from public, anon, authenticated;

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
  v_problem text;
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
  where id = p_driver_id
    and is_active = true
    and archived_at is null;

  if not found then
    raise exception 'Driver tidak ditemukan atau nonaktif' using errcode = '22023';
  end if;

  v_problem := private.driver_assignment_problem(p_driver_id);
  if v_problem is not null then
    raise exception '%', v_problem using errcode = '22023';
  end if;

  select * into v_vehicle
  from public.vehicles
  where id = v_driver.vehicle_id
    and is_active = true;

  if not found then
    raise exception 'Kendaraan driver tidak tersedia' using errcode = '22023';
  end if;

  v_status := case
    when v_order.status = 'Divalidasi' then 'Pickup'::public.order_status
    else v_order.status
  end;

  update public.orders
  set driver_id = v_driver.id,
      vehicle_id = v_vehicle.id,
      status = v_status
  where id = v_order.id
  returning * into v_order;

  v_detail := v_driver.name || ' · ' || v_vehicle.plate;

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

create or replace function public.driver_confirm_pickup(
  p_order_code text,
  p_actual_weight_kg numeric,
  p_photo_path text,
  p_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver public.drivers%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_order public.orders%rowtype;
  v_fit public.fit_to_work_checks%rowtype;
  v_p2h public.p2h_checks%rowtype;
  v_temp public.temperature_readings%rowtype;
  v_today date;
  v_photo text;
  v_note text;
  v_detail text;
begin
  select d.* into v_driver
  from public.drivers d
  where d.auth_user_id = (select auth.uid())
    and d.is_active = true
    and d.archived_at is null;

  if not found then
    raise exception 'Akun driver tidak aktif' using errcode = '42501';
  end if;

  select o.* into v_order
  from public.orders o
  where o.code = trim(p_order_code)
    and o.driver_id = v_driver.id
  for update;

  if not found then
    raise exception 'Order tidak ditemukan untuk driver ini' using errcode = '42501';
  end if;

  if v_order.status <> 'Pickup' then
    raise exception 'Order belum siap untuk pickup' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.order_proofs p
    where p.order_id = v_order.id and p.proof_type = 'pickup'
  ) then
    raise exception 'Bukti pickup sudah dicatat' using errcode = '22023';
  end if;

  v_today := private.jakarta_today();

  select * into v_fit
  from public.fit_to_work_checks c
  where c.driver_id = v_driver.id
    and c.operational_date = v_today
  order by c.checked_at desc
  limit 1;

  if not found then
    raise exception 'Lengkapi Fit to Work hari ini sebelum pickup' using errcode = '22023';
  end if;
  if not v_fit.passed then
    raise exception 'Fit to Work belum lulus' using errcode = '22023';
  end if;

  if v_driver.vehicle_id is null then
    raise exception 'Kendaraan driver belum diatur admin' using errcode = '22023';
  end if;

  select * into v_vehicle
  from public.vehicles v
  where v.id = v_driver.vehicle_id and v.is_active = true;
  if not found then
    raise exception 'Kendaraan driver tidak tersedia' using errcode = '22023';
  end if;
  if not v_vehicle.cold_chain then
    raise exception 'Kendaraan driver belum memiliki box cold chain' using errcode = '22023';
  end if;

  select * into v_p2h
  from public.p2h_checks c
  where c.driver_id = v_driver.id
    and c.vehicle_id = v_vehicle.id
    and c.operational_date = v_today
  order by c.checked_at desc
  limit 1;

  if not found then
    raise exception 'Lengkapi P2H kendaraan hari ini sebelum pickup' using errcode = '22023';
  end if;
  if v_p2h.blocked then
    raise exception 'P2H kendaraan belum lulus' using errcode = '22023';
  end if;

  select * into v_temp
  from public.temperature_readings r
  where r.order_id = v_order.id and r.stage = 'awal';

  if not found then
    raise exception 'Catat suhu awal sebelum pickup' using errcode = '22023';
  end if;
  if v_temp.is_deviation and v_temp.decision is null then
    raise exception 'Suhu awal menyimpang, menunggu keputusan admin' using errcode = '22023';
  end if;
  if v_temp.is_deviation and v_temp.decision = 'Tolak' then
    raise exception 'Suhu awal ditolak admin, laporkan kendala' using errcode = '22023';
  end if;

  if v_order.method = 'COD'
    and v_order.cod_collection_point = 'Pickup'
    and not exists (
      select 1 from public.driver_cash_receipts r
      where r.order_id = v_order.id
        and r.collection_point = 'Pickup'
    ) then
    raise exception 'Catat uang COD diterima sebelum konfirmasi pickup'
      using errcode = '22023';
  end if;

  if p_actual_weight_kg is null or p_actual_weight_kg <= 0 or p_actual_weight_kg > 10000 then
    raise exception 'Berat aktual tidak valid' using errcode = '22023';
  end if;

  v_photo := nullif(trim(coalesce(p_photo_path, '')), '');
  if v_photo is null
    or left(v_photo, length('orders/' || v_order.code || '/')) <> 'orders/' || v_order.code || '/'
    or not private.evidence_exists(v_photo) then
    raise exception 'Foto barang belum berhasil diunggah' using errcode = '22023';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if length(coalesce(v_note, '')) > 1000 then
    raise exception 'Catatan pickup terlalu panjang' using errcode = '22023';
  end if;

  insert into public.order_proofs (
    order_id,
    driver_id,
    proof_type,
    photo_path,
    actual_weight_kg,
    note,
    created_by
  )
  values (
    v_order.id,
    v_driver.id,
    'pickup',
    v_photo,
    round(p_actual_weight_kg, 2),
    v_note,
    (select auth.uid())
  );

  update public.orders
  set actual_weight_kg = round(p_actual_weight_kg, 2),
      vehicle_id = v_vehicle.id,
      status = 'Pengantaran'
  where id = v_order.id
  returning * into v_order;

  v_detail := 'Berat aktual ' || trim(to_char(v_order.actual_weight_kg, 'FM999999990.99')) || ' kg';
  if v_order.actual_weight_kg <> v_order.weight_kg then
    v_detail := v_detail || ' · selisih '
      || trim(to_char(v_order.actual_weight_kg - v_order.weight_kg, 'FM999999990.99'))
      || ' kg dari pesanan ' || trim(to_char(v_order.weight_kg, 'FM999999990.99')) || ' kg';
  end if;
  if v_note is not null then
    v_detail := v_detail || ' · ' || v_note;
  end if;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'pickup_confirmed',
    'Pickup dikonfirmasi driver',
    v_detail,
    (select auth.uid()),
    v_driver.name
  );

  return v_order;
end;
$$;

create or replace function public.driver_submit_dropoff(
  p_order_code text,
  p_recipient_name text,
  p_photo_path text,
  p_note text default null
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver public.drivers%rowtype;
  v_order public.orders%rowtype;
  v_temp public.temperature_readings%rowtype;
  v_photo text;
  v_recipient text;
  v_note text;
  v_detail text;
begin
  select d.* into v_driver
  from public.drivers d
  where d.auth_user_id = (select auth.uid())
    and d.is_active = true
    and d.archived_at is null;

  if not found then
    raise exception 'Akun driver tidak aktif' using errcode = '42501';
  end if;

  select o.* into v_order
  from public.orders o
  where o.code = trim(p_order_code)
    and o.driver_id = v_driver.id
  for update;

  if not found then
    raise exception 'Order tidak ditemukan untuk driver ini' using errcode = '42501';
  end if;

  if v_order.status <> 'Pengantaran' then
    raise exception 'Order belum dalam proses pengantaran' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.order_proofs p
    where p.order_id = v_order.id and p.proof_type = 'dropoff'
  ) then
    raise exception 'Bukti drop-off sudah dicatat' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.order_proofs p
    where p.order_id = v_order.id and p.proof_type = 'pickup'
  ) then
    raise exception 'Bukti pickup belum tersedia' using errcode = '22023';
  end if;

  select * into v_temp
  from public.temperature_readings r
  where r.order_id = v_order.id and r.stage = 'tiba';

  if not found then
    raise exception 'Catat suhu tiba sebelum konfirmasi drop-off' using errcode = '22023';
  end if;
  if v_temp.is_deviation and v_temp.decision is null then
    raise exception 'Suhu tiba menyimpang, menunggu keputusan admin' using errcode = '22023';
  end if;
  if v_temp.is_deviation and v_temp.decision = 'Tolak' then
    raise exception 'Suhu tiba ditolak admin, laporkan kendala' using errcode = '22023';
  end if;

  if v_order.method = 'COD'
    and not exists (
      select 1 from public.driver_cash_receipts r
      where r.order_id = v_order.id
        and r.collection_point = v_order.cod_collection_point
    ) then
    raise exception 'Catat uang COD diterima sebelum konfirmasi drop-off'
      using errcode = '22023';
  end if;

  v_recipient := nullif(trim(coalesce(p_recipient_name, '')), '');
  if v_recipient is null or length(v_recipient) > 120 then
    raise exception 'Nama penerima wajib diisi' using errcode = '22023';
  end if;

  v_photo := nullif(trim(coalesce(p_photo_path, '')), '');
  if v_photo is null
    or left(v_photo, length('orders/' || v_order.code || '/')) <> 'orders/' || v_order.code || '/'
    or not private.evidence_exists(v_photo) then
    raise exception 'Foto serah terima belum berhasil diunggah' using errcode = '22023';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if length(coalesce(v_note, '')) > 1000 then
    raise exception 'Catatan drop-off terlalu panjang' using errcode = '22023';
  end if;

  insert into public.order_proofs (
    order_id,
    driver_id,
    proof_type,
    photo_path,
    recipient_name,
    note,
    created_by
  )
  values (
    v_order.id,
    v_driver.id,
    'dropoff',
    v_photo,
    v_recipient,
    v_note,
    (select auth.uid())
  );

  update public.orders
  set status = 'Selesai',
      completed_at = now(),
      payment_status = case
        when method = 'COD' and payment_status = 'Belum bayar'
        then 'Belum disetor'::public.payment_status
        else payment_status
      end
  where id = v_order.id
  returning * into v_order;

  update public.drivers
  set completed_today = completed_today + 1
  where id = v_driver.id;

  if v_order.method = 'COD' and v_order.payment_status = 'Belum disetor' then
    update public.payments
    set status = 'Belum disetor'
    where order_id = v_order.id;
  end if;

  v_detail := 'Diterima oleh ' || v_recipient
    || ' · suhu tiba ' || trim(to_char(v_temp.temp_c, 'FM999999990.99')) || '°C';
  if v_note is not null then
    v_detail := v_detail || ' · ' || v_note;
  end if;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'driver_complete',
    'Barang diterima penerima',
    v_detail,
    (select auth.uid()),
    v_driver.name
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

  if v_order.method = 'COD' then
    raise exception 'Pembayaran COD hanya dapat direkonsiliasi melalui konfirmasi setoran'
      using errcode = '22023';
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
  v_has_receipt boolean;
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

  if v_order.status <> 'Selesai' then
    raise exception 'Setoran COD hanya dapat dikonfirmasi setelah order selesai'
      using errcode = '22023';
  end if;

  select exists (
    select 1 from public.driver_cash_receipts r where r.order_id = v_order.id
  ) into v_has_receipt;

  if not v_has_receipt and not v_order.legacy_cod_settlement then
    raise exception 'Catatan uang diterima driver belum tersedia'
      using errcode = '22023';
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

  update public.driver_cash_receipts
  set reconciled_at = coalesce(reconciled_at, now()),
      reconciled_by = coalesce(reconciled_by, (select auth.uid()))
  where order_id = v_order.id;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'cash_settled',
    'Setoran COD diterima',
    'Setoran ' || v_payment.reference || ' telah diterima'
      || case when v_has_receipt then '' else ' (order lama tanpa catatan penerimaan driver)' end,
    (select auth.uid()),
    v_actor
  );

  return v_payment;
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
  v_problem text;
  v_label text;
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

  if p_status = v_order.status then
    raise exception 'Status order sudah sama' using errcode = '22023';
  end if;

  if not (
    (v_order.status = 'Menunggu' and p_status in ('Divalidasi', 'Dibatalkan'))
    or (v_order.status = 'Divalidasi' and p_status in ('Pickup', 'Bermasalah', 'Dibatalkan'))
    or (v_order.status = 'Pickup' and p_status in ('Pengantaran', 'Bermasalah'))
    or (v_order.status = 'Pengantaran' and p_status in ('Selesai', 'Bermasalah'))
    or (v_order.status = 'Bermasalah' and p_status in ('Divalidasi', 'Pickup', 'Pengantaran', 'Dibatalkan'))
  ) then
    raise exception 'Transisi status tidak valid' using errcode = '22023';
  end if;

  if v_order.status = 'Bermasalah' then
    if length(trim(coalesce(p_note, ''))) = 0 then
      raise exception 'Alasan peninjauan kendala wajib diisi' using errcode = '22023';
    end if;

    if p_status = 'Divalidasi' then
      if v_order.driver_id is not null then
        raise exception 'Order masih ditugaskan; lanjutkan ke pickup atau batalkan'
          using errcode = '22023';
      end if;
      if exists (
        select 1 from public.order_proofs p
        where p.order_id = v_order.id and p.proof_type = 'pickup'
      ) then
        raise exception 'Bukti pickup sudah tersedia' using errcode = '22023';
      end if;
    elsif p_status = 'Pickup' then
      if exists (
        select 1 from public.order_proofs p
        where p.order_id = v_order.id and p.proof_type = 'pickup'
      ) then
        raise exception 'Bukti pickup sudah tersedia' using errcode = '22023';
      end if;
    elsif p_status = 'Pengantaran' then
      if exists (
        select 1 from public.order_proofs p
        where p.order_id = v_order.id and p.proof_type = 'dropoff'
      ) then
        raise exception 'Bukti drop-off sudah tersedia' using errcode = '22023';
      end if;
    end if;
  end if;

  if p_status = 'Pickup' then
    if v_order.driver_id is null then
      raise exception 'Tugaskan driver sebelum pickup' using errcode = '22023';
    end if;

    if v_order.status in ('Divalidasi', 'Bermasalah') then
      v_problem := private.driver_assignment_problem(v_order.driver_id);
      if v_problem is not null then
        raise exception '%', v_problem using errcode = '22023';
      end if;
    end if;
  end if;

  if p_status = 'Pengantaran' then
    if not exists (
      select 1 from public.order_proofs p
      where p.order_id = v_order.id and p.proof_type = 'pickup'
    ) then
      raise exception 'Bukti pickup belum lengkap' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.temperature_readings r
      where r.order_id = v_order.id
        and r.stage = 'awal'
        and (not r.is_deviation or r.decision = 'Lanjut')
    ) then
      raise exception 'Suhu awal belum memenuhi syarat' using errcode = '22023';
    end if;
    if v_order.method = 'COD'
      and v_order.cod_collection_point = 'Pickup'
      and not exists (
        select 1 from public.driver_cash_receipts r
        where r.order_id = v_order.id
          and r.collection_point = 'Pickup'
      ) then
      raise exception 'Catatan uang COD pickup belum tersedia' using errcode = '22023';
    end if;
  end if;

  if p_status = 'Selesai' then
    if not exists (
      select 1 from public.order_proofs p
      where p.order_id = v_order.id and p.proof_type = 'dropoff'
    ) then
      raise exception 'Bukti drop-off belum lengkap' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.temperature_readings r
      where r.order_id = v_order.id
        and r.stage = 'tiba'
        and (not r.is_deviation or r.decision = 'Lanjut')
    ) then
      raise exception 'Suhu tiba belum memenuhi syarat' using errcode = '22023';
    end if;
    if v_order.method = 'COD'
      and not exists (
        select 1 from public.driver_cash_receipts r
        where r.order_id = v_order.id
          and r.collection_point = v_order.cod_collection_point
      ) then
      raise exception 'Catatan uang COD diterima driver belum tersedia' using errcode = '22023';
    end if;
  end if;

  update public.orders
  set status = p_status,
      completed_at = case when p_status = 'Selesai' then now() else completed_at end,
      cancelled_at = case when p_status = 'Dibatalkan' then now() else cancelled_at end,
      payment_status = case
        when p_status = 'Selesai' and method = 'COD' and payment_status = 'Belum bayar'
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
      update public.payments set status = 'Belum disetor' where order_id = v_order.id;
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
  values (v_order.id, 'status_changed', v_label, v_detail, (select auth.uid()), v_actor);

  return v_order;
end;
$$;

revoke all on function public.assign_driver(text, uuid) from public, anon;
revoke all on function public.driver_confirm_pickup(text, numeric, text, text) from public, anon;
revoke all on function public.driver_submit_dropoff(text, text, text, text) from public, anon;
revoke all on function public.verify_payment(text) from public, anon;
revoke all on function public.settle_cash(text) from public, anon;
revoke all on function public.transition_order(text, public.order_status, text) from public, anon;

grant execute on function public.assign_driver(text, uuid) to authenticated;
grant execute on function public.driver_confirm_pickup(text, numeric, text, text) to authenticated;
grant execute on function public.driver_submit_dropoff(text, text, text, text) to authenticated;
grant execute on function public.verify_payment(text) to authenticated;
grant execute on function public.settle_cash(text) to authenticated;
grant execute on function public.transition_order(text, public.order_status, text) to authenticated;
