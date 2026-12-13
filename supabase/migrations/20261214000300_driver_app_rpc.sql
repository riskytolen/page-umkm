-- RPC minimum untuk aplikasi driver Android.
-- Driver hanya dapat mengubah order yang ditugaskan kepadanya.

create or replace function public.driver_touch_last_seen()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.current_driver_id() is null then
    return;
  end if;

  update public.profiles
  set last_seen_at = now()
  where id = (select auth.uid())
    and role = 'driver';
end;
$$;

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
  v_next public.order_status;
  v_label text;
  v_detail text;
begin
  select d.*
  into v_driver
  from public.drivers d
  where d.auth_user_id = (select auth.uid())
    and d.is_active = true
    and d.archived_at is null;

  if not found then
    raise exception 'Akun driver tidak aktif' using errcode = '42501';
  end if;

  select o.*
  into v_order
  from public.orders o
  where o.code = trim(p_order_code)
    and o.driver_id = v_driver.id
  for update;

  if not found then
    raise exception 'Order tidak ditemukan untuk driver ini' using errcode = '42501';
  end if;

  if p_action = 'start_delivery' then
    if v_order.status <> 'Pickup' then
      raise exception 'Order belum siap untuk pengantaran' using errcode = '22023';
    end if;
    v_next := 'Pengantaran';
    v_label := 'Pickup selesai';
    v_detail := coalesce(
      nullif(trim(coalesce(p_note, '')), ''),
      'Barang telah diambil dan dalam perjalanan menuju penerima'
    );
  elsif p_action = 'complete' then
    if v_order.status <> 'Pengantaran' then
      raise exception 'Order belum dalam proses pengantaran' using errcode = '22023';
    end if;
    v_next := 'Selesai';
    v_label := 'Diterima customer';
    v_detail := coalesce(
      nullif(trim(coalesce(p_note, '')), ''),
      'Driver mengonfirmasi barang diterima customer'
    );
  elsif p_action = 'report_issue' then
    if v_order.status not in ('Pickup', 'Pengantaran') then
      raise exception 'Kendala hanya dapat dilaporkan pada order aktif'
        using errcode = '22023';
    end if;
    v_next := 'Bermasalah';
    v_label := 'Kendala dilaporkan driver';
    v_detail := coalesce(
      nullif(trim(coalesce(p_note, '')), ''),
      'Driver melaporkan kendala operasional'
    );
  else
    raise exception 'Aksi driver tidak dikenal' using errcode = '22023';
  end if;

  update public.orders
  set status = v_next,
      completed_at = case when v_next = 'Selesai' then now() else completed_at end,
      payment_status = case
        when v_next = 'Selesai'
          and method = 'COD'
          and payment_status = 'Belum bayar'
        then 'Belum disetor'::public.payment_status
        else payment_status
      end
  where id = v_order.id
  returning * into v_order;

  if v_next = 'Selesai' then
    update public.drivers
    set completed_today = completed_today + 1
    where id = v_driver.id;

    if v_order.payment_status = 'Belum disetor' then
      update public.payments
      set status = 'Belum disetor'
      where order_id = v_order.id;
    end if;
  end if;

  insert into public.order_events (
    order_id,
    event_type,
    label,
    detail,
    actor_id,
    actor_name
  )
  values (
    v_order.id,
    case
      when p_action = 'start_delivery' then 'driver_start_delivery'
      when p_action = 'complete' then 'driver_complete'
      else 'driver_issue'
    end,
    v_label,
    v_detail,
    (select auth.uid()),
    v_driver.name
  );

  return v_order;
end;
$$;

revoke all on function public.driver_touch_last_seen() from public, anon;
revoke all on function public.driver_order_action(text, text, text) from public, anon;
grant execute on function public.driver_touch_last_seen() to authenticated;
grant execute on function public.driver_order_action(text, text, text) to authenticated;

create or replace function public.driver_mark_password_changed()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if private.current_driver_id() is null then
    raise exception 'Akun driver tidak aktif' using errcode = '42501';
  end if;

  update public.profiles
  set must_change_password = false
  where id = (select auth.uid())
    and role = 'driver';
end;
$$;

revoke all on function public.driver_mark_password_changed() from public, anon;
grant execute on function public.driver_mark_password_changed() to authenticated;
