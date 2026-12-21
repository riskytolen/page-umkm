-- RPC pemeriksaan lapangan, bukti order, suhu, dan penerimaan uang driver.
-- Semua aturan blokir dan bukti wajib ditegakkan di server.

create or replace function private.jakarta_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Jakarta')::date;
$$;

create or replace function private.evidence_exists(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'jams-evidence'
      and o.name = p_path
  );
$$;

revoke all on function private.jakarta_today() from public, anon, authenticated;
revoke all on function private.evidence_exists(text) from public, anon, authenticated;

create or replace function public.driver_work_readiness()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver public.drivers%rowtype;
  v_fit public.fit_to_work_checks%rowtype;
  v_p2h public.p2h_checks%rowtype;
  v_today date;
  v_thresholds jsonb;
begin
  select d.* into v_driver
  from public.drivers d
  where d.auth_user_id = (select auth.uid())
    and d.is_active = true
    and d.archived_at is null;

  if not found then
    raise exception 'Akun driver tidak aktif' using errcode = '42501';
  end if;

  v_today := private.jakarta_today();

  select * into v_fit
  from public.fit_to_work_checks c
  where c.driver_id = v_driver.id
    and c.operational_date = v_today
  order by c.checked_at desc
  limit 1;

  select * into v_p2h
  from public.p2h_checks c
  where c.driver_id = v_driver.id
    and c.vehicle_id = v_driver.vehicle_id
    and c.operational_date = v_today
  order by c.checked_at desc
  limit 1;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', t.id,
      'service', t.service,
      'min_c', t.min_c,
      'max_c', t.max_c,
      'effective_from', t.effective_from,
      'note', t.note
    ) order by t.service
  ), '[]'::jsonb)
  into v_thresholds
  from public.temperature_thresholds t
  where t.effective_to is null;

  return jsonb_build_object(
    'operational_date', v_today,
    'driver_id', v_driver.id,
    'vehicle_id', v_driver.vehicle_id,
    'fit', case when v_fit.id is null then null else to_jsonb(v_fit) end,
    'p2h', case when v_p2h.id is null then null else to_jsonb(v_p2h) end,
    'thresholds', v_thresholds
  );
end;
$$;

create or replace function public.driver_submit_fit_to_work(
  p_answers jsonb,
  p_note text default null
)
returns public.fit_to_work_checks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver public.drivers%rowtype;
  v_check public.fit_to_work_checks%rowtype;
  v_note text;
  v_passed boolean;
begin
  select d.* into v_driver
  from public.drivers d
  where d.auth_user_id = (select auth.uid())
    and d.is_active = true
    and d.archived_at is null;

  if not found then
    raise exception 'Akun driver tidak aktif' using errcode = '42501';
  end if;

  if p_answers is null
    or jsonb_typeof(p_answers) <> 'object'
    or jsonb_typeof(p_answers -> 'q1') is distinct from 'boolean'
    or jsonb_typeof(p_answers -> 'q2') is distinct from 'boolean'
    or jsonb_typeof(p_answers -> 'q3') is distinct from 'boolean'
    or jsonb_typeof(p_answers -> 'q4') is distinct from 'boolean'
    or jsonb_typeof(p_answers -> 'q5') is distinct from 'boolean' then
    raise exception 'Semua pertanyaan Fit to Work wajib dijawab' using errcode = '22023';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if length(coalesce(v_note, '')) > 500 then
    raise exception 'Catatan Fit to Work terlalu panjang' using errcode = '22023';
  end if;

  v_passed := (p_answers ->> 'q1')::boolean
    and (p_answers ->> 'q2')::boolean
    and (p_answers ->> 'q3')::boolean
    and (p_answers ->> 'q4')::boolean
    and (p_answers ->> 'q5')::boolean;

  insert into public.fit_to_work_checks (
    driver_id,
    operational_date,
    answers,
    passed,
    note,
    form_version,
    created_by
  )
  values (
    v_driver.id,
    private.jakarta_today(),
    p_answers,
    v_passed,
    v_note,
    1,
    (select auth.uid())
  )
  returning * into v_check;

  update public.drivers
  set fit = case when v_passed then 'Lulus'::public.fit_status else 'Tidak lulus'::public.fit_status end
  where id = v_driver.id;

  return v_check;
end;
$$;

create or replace function public.driver_submit_p2h(
  p_vehicle_id uuid,
  p_odometer_km integer,
  p_answers jsonb,
  p_overall_photo_path text default null,
  p_note text default null
)
returns public.p2h_checks
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver public.drivers%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_item public.p2h_checklist_items%rowtype;
  v_check public.p2h_checks%rowtype;
  v_version integer;
  v_status text;
  v_item_note text;
  v_photo text;
  v_overall text;
  v_note text;
  v_items jsonb := '[]'::jsonb;
  v_blocked boolean := false;
  v_has_findings boolean := false;
begin
  select d.* into v_driver
  from public.drivers d
  where d.auth_user_id = (select auth.uid())
    and d.is_active = true
    and d.archived_at is null;

  if not found then
    raise exception 'Akun driver tidak aktif' using errcode = '42501';
  end if;

  if v_driver.vehicle_id is null or v_driver.vehicle_id <> p_vehicle_id then
    raise exception 'Kendaraan tidak sesuai dengan penugasan driver' using errcode = '22023';
  end if;

  select * into v_vehicle
  from public.vehicles v
  where v.id = p_vehicle_id
    and v.is_active = true;

  if not found then
    raise exception 'Kendaraan driver tidak tersedia' using errcode = '22023';
  end if;

  if p_odometer_km is null or p_odometer_km < 0 or p_odometer_km > 2000000 then
    raise exception 'Odometer tidak valid' using errcode = '22023';
  end if;

  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    raise exception 'Checklist P2H belum lengkap' using errcode = '22023';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if length(coalesce(v_note, '')) > 500 then
    raise exception 'Catatan P2H terlalu panjang' using errcode = '22023';
  end if;

  select max(c.version) into v_version
  from public.p2h_checklist_items c
  where c.active = true;

  if v_version is null then
    raise exception 'Checklist P2H belum dikonfigurasi' using errcode = '22023';
  end if;

  v_overall := nullif(trim(coalesce(p_overall_photo_path, '')), '');
  if v_overall is not null then
    if left(v_overall, length('p2h/' || v_driver.id::text || '/')) <> 'p2h/' || v_driver.id::text || '/'
      or not private.evidence_exists(v_overall) then
      raise exception 'Foto P2H belum berhasil diunggah' using errcode = '22023';
    end if;
  end if;

  for v_item in
    select c.*
    from public.p2h_checklist_items c
    where c.active = true
      and c.version = v_version
      and v_vehicle.type::text = any (c.vehicle_types)
      and (not c.cold_chain_only or v_vehicle.cold_chain)
    order by c.sort_order, c.code
  loop
    v_status := null;
    v_item_note := null;
    v_photo := null;

    select a.status, nullif(trim(coalesce(a.note, '')), ''), nullif(trim(coalesce(a.photo_path, '')), '')
    into v_status, v_item_note, v_photo
    from jsonb_to_recordset(p_answers) as a(code text, status text, note text, photo_path text)
    where a.code = v_item.code
    limit 1;

    if v_status is null or v_status not in ('Baik', 'Tidak baik', 'Tidak berlaku') then
      raise exception 'Checklist P2H belum lengkap' using errcode = '22023';
    end if;

    if v_item.critical and v_status <> 'Baik' then
      if v_status = 'Tidak berlaku' then
        raise exception 'Item kritis tidak boleh ditandai tidak berlaku' using errcode = '22023';
      end if;
      v_blocked := true;
    end if;

    if v_status = 'Tidak baik' then
      v_has_findings := true;
      if v_photo is null
        or left(v_photo, length('p2h/' || v_driver.id::text || '/')) <> 'p2h/' || v_driver.id::text || '/'
        or not private.evidence_exists(v_photo) then
        raise exception 'Foto wajib untuk temuan P2H' using errcode = '22023';
      end if;
    else
      v_photo := null;
    end if;

    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'code', v_item.code,
      'label', v_item.label,
      'critical', v_item.critical,
      'status', v_status,
      'note', v_item_note,
      'photo_path', v_photo
    ));
  end loop;

  if jsonb_array_length(v_items) = 0 then
    raise exception 'Checklist P2H belum dikonfigurasi' using errcode = '22023';
  end if;

  insert into public.p2h_checks (
    driver_id,
    vehicle_id,
    operational_date,
    odometer_km,
    items,
    overall_photo_path,
    note,
    blocked,
    has_findings,
    checklist_version,
    created_by
  )
  values (
    v_driver.id,
    v_vehicle.id,
    private.jakarta_today(),
    p_odometer_km,
    v_items,
    v_overall,
    v_note,
    v_blocked,
    v_has_findings,
    v_version,
    (select auth.uid())
  )
  returning * into v_check;

  update public.vehicles
  set odometer_km = p_odometer_km,
      p2h = case
        when v_blocked or v_has_findings then 'Perlu perbaikan'::public.p2h_status
        else 'Lulus'::public.p2h_status
      end
  where id = v_vehicle.id;

  return v_check;
end;
$$;

create or replace function public.driver_submit_temperature(
  p_order_code text,
  p_stage public.temperature_stage,
  p_temp_c numeric,
  p_photo_path text
)
returns public.temperature_readings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver public.drivers%rowtype;
  v_order public.orders%rowtype;
  v_threshold public.temperature_thresholds%rowtype;
  v_reading public.temperature_readings%rowtype;
  v_photo text;
  v_deviation boolean;
  v_label text;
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

  if p_stage = 'awal' and v_order.status <> 'Pickup' then
    raise exception 'Suhu awal hanya dapat dicatat pada tahap pickup' using errcode = '22023';
  end if;

  if p_stage = 'tiba' and v_order.status <> 'Pengantaran' then
    raise exception 'Suhu tiba hanya dapat dicatat saat pengantaran' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.temperature_readings r
    where r.order_id = v_order.id and r.stage = p_stage
  ) then
    raise exception 'Suhu tahap ini sudah dicatat' using errcode = '22023';
  end if;

  if p_temp_c is null or p_temp_c < -80 or p_temp_c > 80 then
    raise exception 'Nilai suhu tidak valid' using errcode = '22023';
  end if;

  v_photo := nullif(trim(coalesce(p_photo_path, '')), '');
  if v_photo is null
    or left(v_photo, length('orders/' || v_order.code || '/')) <> 'orders/' || v_order.code || '/'
    or not private.evidence_exists(v_photo) then
    raise exception 'Foto termometer belum berhasil diunggah' using errcode = '22023';
  end if;

  select * into v_threshold
  from public.temperature_thresholds t
  where t.service = v_order.service
    and t.effective_to is null
  order by t.effective_from desc
  limit 1;

  if not found then
    raise exception 'Batas suhu layanan belum diatur admin' using errcode = '22023';
  end if;

  v_deviation := p_temp_c < v_threshold.min_c or p_temp_c > v_threshold.max_c;

  insert into public.temperature_readings (
    order_id,
    driver_id,
    stage,
    temp_c,
    photo_path,
    threshold_id,
    min_c,
    max_c,
    is_deviation,
    created_by
  )
  values (
    v_order.id,
    v_driver.id,
    p_stage,
    round(p_temp_c, 2),
    v_photo,
    v_threshold.id,
    v_threshold.min_c,
    v_threshold.max_c,
    v_deviation,
    (select auth.uid())
  )
  returning * into v_reading;

  v_label := case when p_stage = 'awal' then 'Suhu awal dicatat' else 'Suhu tiba dicatat' end;
  v_detail := 'Suhu ' || trim(to_char(v_reading.temp_c, 'FM999999990.99')) || '°C'
    || ' (ambang ' || trim(to_char(v_threshold.min_c, 'FM999999990.99')) || ' s.d. '
    || trim(to_char(v_threshold.max_c, 'FM999999990.99')) || '°C)'
    || case when v_deviation then ' · menyimpang, menunggu keputusan admin' else ' · sesuai' end;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (v_order.id, 'temperature_recorded', v_label, v_detail, (select auth.uid()), v_driver.name);

  return v_reading;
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

create or replace function public.driver_record_cash_receipt(
  p_order_code text,
  p_amount integer,
  p_note text default null
)
returns public.driver_cash_receipts
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_driver public.drivers%rowtype;
  v_order public.orders%rowtype;
  v_receipt public.driver_cash_receipts%rowtype;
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

  if v_order.method <> 'COD' then
    raise exception 'Order ini bukan pembayaran COD' using errcode = '22023';
  end if;

  if v_order.status = 'Dibatalkan' then
    raise exception 'Order yang dibatalkan tidak dapat dicatat pembayarannya' using errcode = '22023';
  end if;

  if v_order.cod_collection_point = 'Pickup' then
    if v_order.status not in ('Pickup', 'Pengantaran', 'Selesai') then
      raise exception 'Penagihan pickup belum dapat dicatat pada status order ini' using errcode = '22023';
    end if;
  else
    if v_order.status not in ('Pengantaran', 'Selesai') then
      raise exception 'Penagihan drop-off belum dapat dicatat pada status order ini' using errcode = '22023';
    end if;
  end if;

  if exists (
    select 1 from public.driver_cash_receipts r where r.order_id = v_order.id
  ) then
    raise exception 'Uang untuk order ini sudah dicatat' using errcode = '22023';
  end if;

  if p_amount is null or p_amount <= 0 or p_amount > 100000000 then
    raise exception 'Nominal uang diterima tidak valid' using errcode = '22023';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if length(coalesce(v_note, '')) > 500 then
    raise exception 'Catatan penerimaan terlalu panjang' using errcode = '22023';
  end if;

  insert into public.driver_cash_receipts (
    order_id,
    driver_id,
    amount,
    method,
    collection_point,
    note,
    created_by
  )
  values (
    v_order.id,
    v_driver.id,
    p_amount,
    'COD',
    v_order.cod_collection_point,
    v_note,
    (select auth.uid())
  )
  returning * into v_receipt;

  v_detail := 'Rp' || to_char(p_amount, 'FM999G999G999G990')
    || ' diterima pada titik ' || v_order.cod_collection_point;
  if p_amount <> v_order.fare then
    v_detail := v_detail || ' · selisih Rp'
      || to_char(abs(p_amount - v_order.fare), 'FM999G999G999G990')
      || ' dari tagihan Rp' || to_char(v_order.fare, 'FM999G999G999G990');
  end if;
  if v_note is not null then
    v_detail := v_detail || ' · ' || v_note;
  end if;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'cash_reported',
    'Uang diterima driver dicatat',
    v_detail,
    (select auth.uid()),
    v_driver.name
  );

  return v_receipt;
end;
$$;

create or replace function public.admin_set_temperature_threshold(
  p_service public.service_type,
  p_min_c numeric,
  p_max_c numeric,
  p_note text default null
)
returns public.temperature_thresholds
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor text;
  v_note text;
  v_previous public.temperature_thresholds%rowtype;
  v_threshold public.temperature_thresholds%rowtype;
begin
  if not (select private.is_operations()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  v_actor := (select private.require_actor());

  if p_service is null then
    raise exception 'Layanan suhu wajib dipilih' using errcode = '22023';
  end if;

  if p_min_c is null or p_max_c is null or p_min_c < -100 or p_max_c > 100 or p_min_c >= p_max_c then
    raise exception 'Rentang suhu tidak valid' using errcode = '22023';
  end if;

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if length(coalesce(v_note, '')) > 500 then
    raise exception 'Catatan batas suhu terlalu panjang' using errcode = '22023';
  end if;

  select * into v_previous
  from public.temperature_thresholds t
  where t.service = p_service and t.effective_to is null
  for update;

  if found then
    update public.temperature_thresholds
    set effective_to = now()
    where id = v_previous.id;
  end if;

  insert into public.temperature_thresholds (
    service,
    min_c,
    max_c,
    note,
    created_by
  )
  values (
    p_service,
    round(p_min_c, 2),
    round(p_max_c, 2),
    v_note,
    (select auth.uid())
  )
  returning * into v_threshold;

  insert into public.admin_audit_logs (
    actor_id,
    actor_name,
    action,
    target_type,
    target_id,
    previous_data,
    new_data
  )
  values (
    (select auth.uid()),
    v_actor,
    'temperature_threshold.update',
    'temperature_threshold',
    v_threshold.service::text,
    case when v_previous.id is null then null else jsonb_build_object(
      'id', v_previous.id,
      'min_c', v_previous.min_c,
      'max_c', v_previous.max_c
    ) end,
    jsonb_build_object(
      'id', v_threshold.id,
      'min_c', v_threshold.min_c,
      'max_c', v_threshold.max_c,
      'note', v_threshold.note
    )
  );

  return v_threshold;
end;
$$;

create or replace function public.admin_decide_temperature_reading(
  p_reading_id uuid,
  p_decision public.temperature_decision,
  p_note text
)
returns public.temperature_readings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor text;
  v_reading public.temperature_readings%rowtype;
  v_order public.orders%rowtype;
  v_note text;
  v_label text;
begin
  if not (select private.is_operations()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;

  v_actor := (select private.require_actor());

  v_note := nullif(trim(coalesce(p_note, '')), '');
  if v_note is null or length(v_note) > 500 then
    raise exception 'Alasan keputusan wajib diisi (maksimal 500 karakter)' using errcode = '22023';
  end if;

  select * into v_reading
  from public.temperature_readings r
  where r.id = p_reading_id
  for update;

  if not found then
    raise exception 'Pengukuran suhu tidak ditemukan' using errcode = '22023';
  end if;

  if not v_reading.is_deviation then
    raise exception 'Pengukuran ini tidak menyimpang' using errcode = '22023';
  end if;

  if v_reading.decision is not null then
    raise exception 'Keputusan untuk pengukuran ini sudah dicatat' using errcode = '22023';
  end if;

  select * into v_order from public.orders o where o.id = v_reading.order_id;

  update public.temperature_readings
  set decision = p_decision,
      decision_note = v_note,
      decided_by = (select auth.uid()),
      decided_at = now()
  where id = v_reading.id
  returning * into v_reading;

  v_label := case
    when p_decision = 'Lanjut' then 'Penyimpangan suhu dilanjutkan admin'
    else 'Penyimpangan suhu ditolak admin'
  end;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'temperature_decided',
    v_label,
    'Tahap ' || v_reading.stage::text || ' · suhu '
      || trim(to_char(v_reading.temp_c, 'FM999999990.99')) || '°C'
      || ' (ambang ' || trim(to_char(v_reading.min_c, 'FM999999990.99')) || ' s.d. '
      || trim(to_char(v_reading.max_c, 'FM999999990.99')) || '°C) · ' || v_note,
    (select auth.uid()),
    v_actor
  );

  insert into public.admin_audit_logs (
    actor_id,
    actor_name,
    action,
    target_type,
    target_id,
    previous_data,
    new_data
  )
  values (
    (select auth.uid()),
    v_actor,
    'temperature_reading.decision',
    'temperature_reading',
    v_reading.id::text,
    jsonb_build_object('decision', null),
    jsonb_build_object(
      'decision', p_decision,
      'note', v_note,
      'order_code', v_order.code,
      'stage', v_reading.stage,
      'temp_c', v_reading.temp_c
    )
  );

  return v_reading;
end;
$$;

-- Aksi lama yang melewati bukti ditutup. Lapor kendala tetap tersedia.
create or replace function public.driver_order_action(
  p_order_code text,
  p_action text,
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

  if p_action in ('start_delivery', 'complete') then
    raise exception 'Gunakan formulir bukti pickup atau drop-off di aplikasi terbaru'
      using errcode = '22023';
  end if;

  if p_action <> 'report_issue' then
    raise exception 'Aksi driver tidak dikenal' using errcode = '22023';
  end if;

  if v_order.status not in ('Pickup', 'Pengantaran') then
    raise exception 'Kendala hanya dapat dilaporkan pada order aktif' using errcode = '22023';
  end if;

  v_detail := coalesce(
    nullif(trim(coalesce(p_note, '')), ''),
    'Driver melaporkan kendala operasional'
  );

  update public.orders
  set status = 'Bermasalah'
  where id = v_order.id
  returning * into v_order;

  insert into public.order_events (order_id, event_type, label, detail, actor_id, actor_name)
  values (
    v_order.id,
    'driver_issue',
    'Kendala dilaporkan driver',
    v_detail,
    (select auth.uid()),
    v_driver.name
  );

  return v_order;
end;
$$;

-- Jalur admin tetap tidak boleh melewati bukti pickup/drop-off dan suhu.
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

drop function if exists public.create_order(
  uuid,
  public.service_type,
  numeric,
  text,
  text,
  text,
  numeric,
  public.payment_method,
  text,
  text
);

create function public.create_order(
  p_customer_id uuid,
  p_service public.service_type,
  p_weight_kg numeric,
  p_recipient_name text,
  p_recipient_address text,
  p_recipient_zone text,
  p_distance_km numeric,
  p_method public.payment_method,
  p_pickup_window text,
  p_notes text default null,
  p_cod_collection_point text default 'Drop-off'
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

  if p_cod_collection_point is null
    or p_cod_collection_point not in ('Pickup', 'Drop-off') then
    raise exception 'Titik penagihan COD tidak valid' using errcode = '22023';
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
    created_by,
    cod_collection_point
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
    (select auth.uid()),
    p_cod_collection_point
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

  update public.driver_cash_receipts
  set reconciled_at = coalesce(reconciled_at, now()),
      reconciled_by = coalesce(reconciled_by, (select auth.uid()))
  where order_id = v_order.id;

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

revoke all on function private.jakarta_today() from public, anon, authenticated;
revoke all on function private.evidence_exists(text) from public, anon, authenticated;

revoke all on function public.driver_work_readiness() from public, anon;
revoke all on function public.driver_submit_fit_to_work(jsonb, text) from public, anon;
revoke all on function public.driver_submit_p2h(uuid, integer, jsonb, text, text) from public, anon;
revoke all on function public.driver_submit_temperature(text, public.temperature_stage, numeric, text) from public, anon;
revoke all on function public.driver_confirm_pickup(text, numeric, text, text) from public, anon;
revoke all on function public.driver_submit_dropoff(text, text, text, text) from public, anon;
revoke all on function public.driver_record_cash_receipt(text, integer, text) from public, anon;
revoke all on function public.admin_set_temperature_threshold(public.service_type, numeric, numeric, text) from public, anon;
revoke all on function public.admin_decide_temperature_reading(uuid, public.temperature_decision, text) from public, anon;
revoke all on function public.driver_order_action(text, text, text) from public, anon;
revoke all on function public.transition_order(text, public.order_status, text) from public, anon;
revoke all on function public.create_order(uuid, public.service_type, numeric, text, text, text, numeric, public.payment_method, text, text, text) from public, anon;
revoke all on function public.settle_cash(text) from public, anon;

grant execute on function public.driver_work_readiness() to authenticated;
grant execute on function public.driver_submit_fit_to_work(jsonb, text) to authenticated;
grant execute on function public.driver_submit_p2h(uuid, integer, jsonb, text, text) to authenticated;
grant execute on function public.driver_submit_temperature(text, public.temperature_stage, numeric, text) to authenticated;
grant execute on function public.driver_confirm_pickup(text, numeric, text, text) to authenticated;
grant execute on function public.driver_submit_dropoff(text, text, text, text) to authenticated;
grant execute on function public.driver_record_cash_receipt(text, integer, text) to authenticated;
grant execute on function public.admin_set_temperature_threshold(public.service_type, numeric, numeric, text) to authenticated;
grant execute on function public.admin_decide_temperature_reading(uuid, public.temperature_decision, text) to authenticated;
grant execute on function public.driver_order_action(text, text, text) to authenticated;
grant execute on function public.transition_order(text, public.order_status, text) to authenticated;
grant execute on function public.create_order(uuid, public.service_type, numeric, text, text, text, numeric, public.payment_method, text, text, text) to authenticated;
grant execute on function public.settle_cash(text) to authenticated;
