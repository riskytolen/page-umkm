# JAMS Driver — Flutter Android

Aplikasi Android untuk driver JAMS Same Day Delivery. Terhubung ke project
Supabase yang sama dengan panel admin.

- Minimum Android 8.0 (API 26).
- Application ID: `id.jams.driver`.
- Target distribusi awal: APK internal/pilot.

## Fitur fondasi

- Login akun driver yang dibuat Super Admin.
- Session Supabase persisten.
- Wajib mengganti password sementara saat login pertama.
- Daftar job yang ditugaskan ke driver.
- Detail pickup, drop-off, layanan, berat, tarif, dan pembayaran.
- Aksi `Mulai pengantaran`, `Konfirmasi diterima`, dan `Laporkan kendala`.
- Buka peta dan telepon melalui aplikasi Android.
- Profil driver, kendaraan, dan logout.
- Tema dan widget reusable yang mengikuti visual panel admin JAMS.

## Prasyarat

1. Flutter 3.41+ dan Android SDK.
2. Migrasi Supabase dari folder `../supabase/migrations` sudah dijalankan.
3. Akun driver dibuat dari portal web oleh Super Admin.
4. Publishable/anon key Supabase.

Jangan memakai `service_role` di aplikasi Flutter.

## Menjalankan

```bash
flutter pub get

flutter run --dart-define=SUPABASE_URL=https://eighhdsukeklzhysisfr.supabase.co --dart-define=SUPABASE_ANON_KEY=sb_publishable_xxxxxxxxxxxxx
```

## Build APK

```bash
flutter build apk --release --dart-define=SUPABASE_URL=https://eighhdsukeklzhysisfr.supabase.co --dart-define=SUPABASE_ANON_KEY=sb_publishable_xxxxxxxxxxxxx
```

Hasil: `build/app/outputs/flutter-apk/app-release.apk`.

Build release saat ini memakai debug signing dari template Flutter agar dapat
diuji di perangkat. Sebelum distribusi Play Store, buat keystore release dan
ganti `signingConfig` pada `android/app/build.gradle.kts`.

## Struktur

```text
lib/
  core/
    config/       # URL dan key Supabase dari dart-define
    theme/        # warna dan ThemeData JAMS
    widgets/      # button, card, field, status pill, action sheet
  data/
    models/       # session driver dan job
    driver_repository.dart
  features/
    auth/
    jobs/
    activity/
    profile/
    shell/
  state/
    app_state.dart
```

## Keamanan

- RLS membatasi driver hanya ke data miliknya.
- Aksi status memakai RPC `driver_order_action`, bukan update tabel langsung.
- Akun nonaktif/arsip tidak dapat memuat session.
- Service role tidak pernah dikirim ke aplikasi.

## Status pengembangan

Fondasi login, daftar job, detail, dan transisi status sudah tersedia.
Tahap berikutnya: Fit to Work, P2H, bukti foto/GPS, cold-chain check, offline
queue, dan push notification.
