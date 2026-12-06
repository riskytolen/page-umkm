-- Gabungkan dua policy SELECT profiles menjadi satu agar tidak dievaluasi ganda.
-- Akses tetap: profil sendiri atau Super Admin.

drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_select_super_admin" on public.profiles;

create policy "profiles_select_authenticated"
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
  or (select private.is_super_admin())
);
