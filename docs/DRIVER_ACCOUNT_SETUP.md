# Aktivasi Akun Driver JAMS

Panduan sekali jalan untuk mengaktifkan pengelolaan akun driver di portal web
dan aplikasi Android.

## 1. Jalankan migrasi Supabase

Buka **Supabase Dashboard → SQL Editor**, lalu jalankan tiga file berikut
secara berurutan. Jalankan file 001 **terpisah** dan tunggu selesai sebelum
menjalankan 002, karena PostgreSQL memerlukan nilai enum baru sudah commit
sebelum dipakai:

1. `supabase/migrations/20261214000100_add_driver_app_role.sql`
2. `supabase/migrations/20261214000200_driver_accounts_and_rls.sql`
3. `supabase/migrations/20261214000300_driver_app_rpc.sql`

Jika memakai Supabase CLI:

```bash
supabase db push
```

Jangan menjalankan migrasi 002 sebelum 001 selesai. Nilai enum `driver` harus
sudah commit sebelum policy dan RPC memakainya.

## 2. Tambahkan service role key di server

Ambil **service role key** dari:

```text
Supabase Dashboard → Project Settings → API Keys
```

Tambahkan ke `.env.local` untuk lokal:

```env
SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxxxxxxxxxxxx
```

Tambahkan nama environment yang sama di Vercel untuk Production, Preview, dan
Development, lalu redeploy.

Aturan keamanan:

- Jangan memakai prefix `NEXT_PUBLIC_`.
- Jangan mengirim key ini ke Flutter.
- Jangan commit key ke Git.
- Key hanya dipakai server action Next.js.

## 3. Verifikasi portal web

1. Login sebagai `super_admin`.
2. Buka halaman **Driver**.
3. Pastikan banner “Pengelolaan akun belum aktif” tidak muncul.
4. Klik **Tambah driver**.
5. Isi data driver dan aktifkan **Buat akun sekarang**.
6. Simpan email dan password sementara untuk diberikan ke driver.

Super Admin dapat dari detail driver:

- Membuat akun untuk driver lama.
- Mengubah email dan data operasional.
- Reset password.
- Menonaktifkan/mengaktifkan akun.
- Mengarsipkan driver.
- Menghapus permanen jika belum ada riwayat order.

## 4. Build aplikasi Android

Gunakan publishable/anon key, bukan service role:

```bash
cd driver_app
flutter pub get

flutter run --dart-define=SUPABASE_URL=https://eighhdsukeklzhysisfr.supabase.co --dart-define=SUPABASE_ANON_KEY=sb_publishable_xxxxxxxxxxxxx
```

Build APK:

```bash
flutter build apk --release --dart-define=SUPABASE_URL=https://eighhdsukeklzhysisfr.supabase.co --dart-define=SUPABASE_ANON_KEY=sb_publishable_xxxxxxxxxxxxx
```

## 5. Uji login driver

1. Buka aplikasi Android.
2. Login dengan email dan password sementara.
3. Aplikasi wajib meminta penggantian password.
4. Setelah password diganti, daftar job tampil.
5. Admin perlu memvalidasi dan menugaskan order ke driver.
6. Driver dapat memulai pengantaran, menyelesaikan job, atau melaporkan kendala.

## Troubleshooting

| Gejala | Penyebab | Tindakan |
| --- | --- | --- |
| Banner akun belum aktif | Key atau migrasi belum siap | Cek `SUPABASE_SERVICE_ROLE_KEY` dan tiga migrasi |
| Login driver ditolak | Akun bukan role driver / driver nonaktif | Cek `profiles.role` dan `drivers.is_active` |
| Job kosong | Belum ada order yang ditugaskan | Assign order dari Dispatch/Detail Order |
| Aksi job gagal | Status tidak valid / bukan order driver | Muat ulang, cek status di admin |
| Build Flutter konfigurasi kosong | `dart-define` belum diisi | Ulangi perintah build dengan key publishable |
