-- Driver yang sedang ditugaskan pada order tetap dapat melihat bukti dan
-- pengukuran order tersebut bila terjadi pergantian driver.

drop policy if exists "temperature_readings_select_self" on public.temperature_readings;
create policy "temperature_readings_select_self"
on public.temperature_readings for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = temperature_readings.order_id
      and o.driver_id = (select private.current_driver_id())
  )
);

drop policy if exists "order_proofs_select_self" on public.order_proofs;
create policy "order_proofs_select_self"
on public.order_proofs for select to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_proofs.order_id
      and o.driver_id = (select private.current_driver_id())
  )
);

drop policy if exists "driver_cash_receipts_select_self" on public.driver_cash_receipts;
create policy "driver_cash_receipts_select_self"
on public.driver_cash_receipts for select to authenticated
using (
  driver_id = (select private.current_driver_id())
  or exists (
    select 1
    from public.orders o
    where o.id = driver_cash_receipts.order_id
      and o.driver_id = (select private.current_driver_id())
  )
);
