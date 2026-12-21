-- Gunakan clock_timestamp agar riwayat pemeriksaan ulang selalu terurut,
-- termasuk saat beberapa RPC dipanggil dalam transaksi yang sama.

alter table public.fit_to_work_checks
  alter column checked_at set default clock_timestamp();

alter table public.p2h_checks
  alter column checked_at set default clock_timestamp();

alter table public.temperature_readings
  alter column checked_at set default clock_timestamp();

alter table public.order_proofs
  alter column created_at set default clock_timestamp();

alter table public.driver_cash_receipts
  alter column received_at set default clock_timestamp();

alter table public.temperature_thresholds
  alter column effective_from set default clock_timestamp();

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
    set effective_to = clock_timestamp()
    where id = v_previous.id;
  end if;

  insert into public.temperature_thresholds (
    service,
    min_c,
    max_c,
    effective_from,
    note,
    created_by
  )
  values (
    p_service,
    round(p_min_c, 2),
    round(p_max_c, 2),
    clock_timestamp(),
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
