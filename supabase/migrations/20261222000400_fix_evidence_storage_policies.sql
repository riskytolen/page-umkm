-- Kualifikasi objects.name agar tidak tertangkap oleh kolom drivers.name
-- di dalam subquery policy Storage.

drop policy if exists "jams_evidence_select" on storage.objects;
create policy "jams_evidence_select"
on storage.objects for select to authenticated
using (
  bucket_id = 'jams-evidence'
  and (
    (select private.is_admin_role())
    or (
      (storage.foldername(objects.name))[1] = 'orders'
      and exists (
        select 1
        from public.orders o
        join public.drivers d on d.id = o.driver_id
        where o.code = (storage.foldername(objects.name))[2]
          and d.auth_user_id = (select auth.uid())
          and d.is_active = true
          and d.archived_at is null
      )
    )
    or (
      (storage.foldername(objects.name))[1] = 'p2h'
      and (storage.foldername(objects.name))[2] = (select private.current_driver_id())::text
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
      (storage.foldername(objects.name))[1] = 'orders'
      and exists (
        select 1
        from public.orders o
        join public.drivers d on d.id = o.driver_id
        where o.code = (storage.foldername(objects.name))[2]
          and d.auth_user_id = (select auth.uid())
          and d.is_active = true
          and d.archived_at is null
      )
    )
    or (
      (storage.foldername(objects.name))[1] = 'p2h'
      and (storage.foldername(objects.name))[2] = (select private.current_driver_id())::text
    )
  )
);
