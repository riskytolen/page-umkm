# JAMS Logistics — Panel Admin

Prototype UI panel admin operasional **Same Day Delivery UMKM** untuk JAMS Logistics.
Dibangun dari referensi desain `jams-sdd-dashboard-v3.html` dengan stack
**Next.js + TypeScript + Tailwind CSS + shadcn/ui**.

Panel admin sudah memakai **Supabase Auth** dengan session cookie server-side,
tiga role internal, dan guard route di server. Modul **Order** sudah terhubung
penuh ke Supabase: customer, kendaraan, driver, order, audit status, dan
pembayaran tersimpan permanen. Modul lain seperti laporan suhu dan P2H masih
memakai data demo sampai integrasinya dikerjakan.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Perintah lain:

```bash
npm run build   # build produksi (Turbopack)
npm start       # jalankan hasil build
npm run lint    # ESLint
npx tsc --noEmit # pemeriksaan TypeScript
```

## Konfigurasi environment

Salin template lalu isi **Publishable Key** dari
`Supabase Dashboard → Project Settings → API Keys`:

```bash
Copy-Item .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://eighhdsukeklzhysisfr.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxxxxxxx
SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxxxxxxxxxxxx
```

`NEXT_PUBLIC_*` aman dipakai browser. `SUPABASE_SERVICE_ROLE_KEY` **hanya**
dipakai server action Next.js untuk membuat, mereset, menonaktifkan, dan
menghapus akun driver. Jangan pernah memberi prefix `NEXT_PUBLIC_`, jangan
mengirimnya ke Flutter, dan jangan commit ke Git. File `.env.local` serta
`opencode.jsonc` sudah diabaikan Git.

## Autentikasi & role

- **Supabase Auth** email/password dengan cookie session melalui `@supabase/ssr`.
- **Pendaftaran publik dimatikan**; akun admin dibuat manual oleh Super Admin.
- Profil admin disimpan di tabel `public.profiles` dan terhubung ke `auth.users`.
- Role panel web: `super_admin`, `operator`, `finance`.
- Role aplikasi Android: `driver`.
- RLS membatasi user biasa hanya dapat membaca profilnya sendiri. Driver hanya
  dapat membaca order, customer, kendaraan, pembayaran, dan event miliknya.
- Helper RLS berada di schema `private` agar tidak terekspos melalui PostgREST.
- `src/proxy.ts` memperbarui session dan mengarahkan user tanpa session ke `/login`.
- `src/app/(admin)/layout.tsx` memeriksa user, status aktif, dan permission route
  di server. Menu yang disembunyikan **bukan** satu-satunya proteksi.

| Modul | Super Admin | Operator | Finance |
| --- | --- | --- | --- |
| Dashboard | penuh | penuh | penuh |
| Order | penuh | kelola | lihat |
| Dispatch | penuh | kelola | — |
| Driver / Kendaraan / P2H | penuh | kelola | — |
| Akun aplikasi driver | penuh | — | — |
| Laporan Suhu | penuh | kelola | — |
| Customer | penuh | kelola | lihat |
| Pembayaran | penuh | — | kelola |
| Tarif & Promo | penuh | — | kelola |
| Laporan | penuh | — | kelola |
| Pengaturan sistem | penuh | — | — |

### Menambah akun admin

1. Buka **Supabase Dashboard → Authentication → Users → Add user**.
2. Pastikan email dikonfirmasi. Trigger `on_auth_user_created` otomatis membuat
   profil dengan role `operator`.
3. Ubah role melalui SQL Editor:

```sql
update public.profiles
set role = 'super_admin', full_name = 'Nama Super Admin'
where email = 'admin@contoh.id';
```

4. Untuk menonaktifkan akun tanpa menghapusnya:

```sql
update public.profiles set is_active = false where email = 'user@contoh.id';
```

Migration database tersedia di folder
`supabase/migrations/` (profil/role, helper privat, modul order, dan akun driver).

## Manajemen akun driver

Super Admin dapat membuat akun driver langsung dari halaman **Driver** tanpa
membuka Supabase Dashboard. Operator tetap dapat mengelola data operasional
driver, tetapi tidak dapat membuat atau menghapus akun login.

Alur:

1. Jalankan migrasi `20261214000100_add_driver_app_role.sql` dan
   `20261214000200_driver_accounts_and_rls.sql`.
2. Tambahkan `SUPABASE_SERVICE_ROLE_KEY` pada environment server.
3. Login sebagai Super Admin, buka **Driver → Tambah driver**.
4. Isi data driver, lalu aktifkan **Buat akun sekarang** dan tentukan email
   serta password awal.
5. Driver login ke aplikasi Android dan wajib mengganti password.

Tindakan akun yang tersedia:

- Buat akun untuk driver yang sudah ada.
- Ubah data operasional dan email login.
- Reset password sementara.
- Nonaktifkan/aktifkan akun tanpa menghapus riwayat.
- Arsipkan driver yang memiliki riwayat order.
- Hapus permanen hanya jika driver belum pernah memiliki order.

Semua tindakan sensitif dicatat ke `public.admin_audit_logs` dan hanya dapat
dibaca Super Admin. Penghapusan akun Auth menggunakan service role di server,
bukan dari browser atau aplikasi Flutter.

> Jika banner **Pengelolaan akun belum aktif** muncul, periksa
> `SUPABASE_SERVICE_ROLE_KEY` dan pastikan ketiga migrasi driver sudah dijalankan.
> Panduan langkah demi langkah tersedia di
> [`docs/DRIVER_ACCOUNT_SETUP.md`](docs/DRIVER_ACCOUNT_SETUP.md).

## Aplikasi Driver Android

Aplikasi Flutter berada di folder `driver_app/` dan hanya menargetkan Android.
Fondasi yang tersedia:

- Login akun driver Supabase.
- Wajib mengganti password sementara pada login pertama.
- Daftar job yang ditugaskan dengan filter aktif/selesai/semua.
- Detail pickup dan drop-off, layanan, berat, tarif, dan pembayaran.
- Pemeriksaan harian Fit to Work, P2H kendaraan, suhu awal/tiba, bukti
  pickup/drop-off, dan pencatatan uang COD diterima.
- Laporan kendala tanpa melewati bukti; admin meninjau dan menuliskan alasan
  sebelum melanjutkan atau membatalkan order.
- Profil driver, kendaraan, dan logout.
- Widget serta tema reusable yang konsisten dengan panel admin.

Cara menjalankan dan build APK ada di `driver_app/README.md`. Gunakan
publishable/anon key, **bukan** service role key.

Migrasi `20261214000300_driver_app_rpc.sql` menambahkan RPC khusus driver dan
pembaruan waktu terakhir login.



## Pemeriksaan lapangan & bukti pengiriman

Fitur ini menghubungkan aplikasi driver dan panel admin:

- **Fit to Work** harian sebelum bertugas; hasil gagal memblokir pickup sampai
  pemeriksaan ulang lulus. Riwayat tidak ditimpa dan admin tidak dapat mengubah
  hasilnya dari dashboard.
- **P2H kendaraan** per kendaraan yang dipakai. Item kritis gagal memblokir
  perjalanan dan foto wajib untuk temuan. Checklist awal ada di tabel
  `p2h_checklist_items` dengan versi. Penugasan driver mensyaratkan Fit to
  Work lulus hari itu, kendaraan aktif ber-cold chain, dan P2H driver untuk
  kendaraan tersebut lulus hari itu.
- **Suhu box** awal sebelum pickup dan suhu tiba sebelum drop-off. Admin
  mengatur ambang minimum–maksimum Frozen/Chilled di `/laporan-suhu`; ambang
  berversi dan snapshot tersimpan pada setiap pengukuran. Penyimpangan harus
  diputuskan admin (Lanjut/Tolak) dengan alasan sebelum tahap berikutnya.
- **Bukti pickup**: foto barang dan berat aktual; selisih berat ditandai tanpa
  mengubah tarif otomatis. **Bukti drop-off**: foto serah terima, nama penerima,
  dan suhu tiba. Transisi status hanya lewat RPC yang memeriksa bukti.
- **Uang diterima driver** untuk order COD pada satu titik penagihan
  (Pickup/Drop-off) dan wajib dicatat sebelum konfirmasi pickup/drop-off sesuai
  titiknya. Driver tidak dapat menandai Lunas; Finance hanya dapat
  mengonfirmasi setoran COD setelah order selesai dan catatan penerimaan
  tersedia. Order COD lama yang sudah selesai tetap dapat direkonsiliasi.
- **Order bermasalah** ditinjau admin dengan alasan wajib sebelum dilanjutkan
  ke tahap aman berikutnya atau dibatalkan.
- Bukti disimpan privat di bucket `jams-evidence` dengan RLS; akses admin
  memakai signed URL berdurasi singkat.

RPC terkait: `driver_work_readiness`, `driver_submit_fit_to_work`,
`driver_submit_p2h`, `driver_submit_temperature`, `driver_confirm_pickup`,
`driver_submit_dropoff`, `driver_record_cash_receipt`,
`admin_set_temperature_threshold`, dan `admin_decide_temperature_reading`.
RPC lama `driver_order_action` hanya menerima laporan kendala; aksi pickup/drop-off
harus memakai formulir bukti.

> Sebelum driver dapat mencatat suhu, admin perlu mengatur batas suhu Frozen dan
> Chilled di `/laporan-suhu`. Tanpa ambang aktif, pencatatan suhu sengaja
> diblokir.

## Integrasi Order

Tabel utama:

- `customers` — data UMKM dan alamat pickup.
- `vehicles` — armada, kapasitas, cold chain, dan status P2H.
- `drivers` — status, Fit to Work, dan kendaraan.
- `orders` — order dengan kode otomatis `SDD-000001`, snapshot customer, tarif,
  status, driver, dan pembayaran.
- `order_events` — audit log setiap perubahan status.
- `payments` — tagihan dan status pembayaran.

Penulisan order tidak dilakukan langsung dari client. Semua mutation melewati
RPC `security definer` yang memeriksa role, tarif, transisi status, dan driver:

```text
create_order
assign_driver
transition_order
verify_payment
settle_cash
```

RLS pada `orders`, `payments`, dan `order_events` membatasi akses ke role
admin yang berwenang atau driver yang ditugaskan pada order tersebut. Operator
tidak dapat memverifikasi pembayaran, dan Finance tidak dapat membuat atau
mengubah status operasional order.

### Menjalankan order pertama

Database sengaja dimulai kosong. Urutan yang disarankan:

1. Tambah kendaraan di **Kendaraan → Tambah unit**.
2. Tambah driver di **Driver → Tambah driver** dan pilih kendaraannya.
3. Tambah customer di **Customer → Tambah customer**, atau langsung dari
   dialog **Buat Order**.
4. Buat order. Kode order dibuat otomatis dan tarif dihitung di server.
5. Validasi, tugaskan driver, lalu selesaikan pickup dan pengantaran.
6. Finance memverifikasi transfer/QRIS atau setoran COD di menu Pembayaran.

## Stack

| Bagian        | Teknologi                                  |
| ------------- | ------------------------------------------ |
| Framework     | Next.js 16 (App Router, Turbopack)         |
| Bahasa        | TypeScript                                 |
| Styling       | Tailwind CSS v4                            |
| Komponen UI   | shadcn/ui (Base UI primitives)             |
| Ikon          | Lucide React                               |
| Grafik        | Recharts                                   |
| Notifikasi     | Sonner                                     |
| Font          | Inter (next/font)                          |

## Halaman

| Route             | Isi                                                                 |
| ----------------- | ------------------------------------------------------------------- |
| `/login`          | Login admin: email, password, error state, redirect tujuan awal     |
| `/akses-ditolak`  | Halaman saat role tidak memiliki izin membuka route tertentu        |
| `/`               | Dashboard overview: KPI, analisis status, tren pembayaran, order terbaru, kesiapan operasional |
| `/profil`         | Profil akun yang sedang login: nama, email, role, status            |
| `/order`          | Daftar order, filter status/layanan/driver, pencarian, pagination, buat order manual |
| `/order/[id]`     | Detail order: rute, tarif, driver, riwayat status, aksi validasi/selesai |
| `/dispatch`       | Papan dispatch 4 tahap, penugasan driver, auto-assign, status driver |
| `/driver`         | Kartu driver, status, Fit to Work, kendaraan, detail & order aktif   |
| `/kendaraan`      | Armada, kapasitas, cold chain, P2H, odometer, jadwal servis          |
| `/pembayaran`     | Tagihan, penerimaan, verifikasi transfer, setoran COD                |
| `/tarif-promo`    | Tarif per kg, area layanan 0–20 km, promo, cutoff 11.30              |
| `/customer`       | Database UMKM, nilai transaksi, riwayat order                        |
| `/p2h`            | Pemeriksaan Fit to Work driver dan P2H kendaraan                     |
| `/laporan-suhu`   | Log cold chain, ambang suhu, tingkat kepatuhan                       |
| `/laporan`        | KPI periode, tren pendapatan, komposisi layanan, katalog ekspor      |
| `/pengaturan`     | Profil admin, jam operasional, cutoff, notifikasi, keamanan          |

## Tarif

Aturan tarif mengikuti **Spesifikasi Aplikasi SDD UMKM (Draft Diskusi)**:

- Rp15.000/kg.
- Minimum 1 kg → Rp15.000 per pengiriman.
- Frozen dan Chilled memakai tarif yang sama; biaya cold chain sudah termasuk.
- Satu area layanan 0–20 km dari titik jemput; semua kota dalam radius tersebut memakai tarif yang sama.
- Cutoff same day 11.30 WIB; order setelahnya dijadwalkan hari berikutnya.

Konstanta tarif berada di `src/lib/jams/tariff.ts`, sedangkan konfigurasi area
layanan dan cutoff berada di `src/lib/jams/data.ts`.

## Struktur

```
src/
├─ app/
│  ├─ (auth)/
│  │  ├─ login/                # login + server action
│  │  └─ akses-ditolak/
│  ├─ (admin)/
│  │  ├─ layout.tsx            # guard session + permission + JamsProvider
│  │  ├─ profil/               # profil user aktif
│  │  ├─ page.tsx              # dashboard
│  │  ├─ order/…               # daftar & detail order
│  │  ├─ dispatch/… driver/… kendaraan/…
│  │  ├─ pembayaran/… tarif-promo/… customer/…
│  │  ├─ p2h/… laporan-suhu/… laporan/… pengaturan/…
│  ├─ globals.css              # token warna, radius, tipografi
│  └─ layout.tsx               # root layout, Inter, Toaster
├─ components/
│  ├─ auth/                    # AuthShell, LoginForm, PasswordField
│  ├─ jams/                    # komponen domain & halaman
│  │  ├─ admin-shell.tsx       # grid sidebar + topbar + session provider
│  │  ├─ sidebar.tsx topbar.tsx
│  │  ├─ store.tsx             # state order/customer/driver dari Supabase
│  │  ├─ create-*-dialog.tsx    # form order, customer, driver, kendaraan
│  │  ├─ app-dialog.tsx         # modal form reusable
│  │  ├─ app-select.tsx         # dropdown custom reusable
│  │  ├─ app-date-picker.tsx    # kalender custom reusable
│  │  ├─ confirm-dialog.tsx     # konfirmasi tindakan sensitif
│  │  ├─ form-field.tsx         # field, password, dan section reusable
│  │  ├─ driver-account-*.tsx   # pengelolaan akun driver
│  │  ├─ timeline.tsx           # timeline audit reusable
│  │  ├─ orders-view.tsx dispatch-view.tsx …
│  │  └─ ui-kit.tsx            # tabel, tab filter, stat card
│  └─ ui/                      # komponen shadcn/ui
├─ lib/
│  ├─ auth/
│  │  ├─ actions.ts            # signIn / signOut server actions
│  │  ├─ permissions.ts        # role matrix + permission route
│  │  ├─ redirect.ts           # validasi parameter next
│  │  └─ server.ts             # getAdminProfile / requireAdminProfile
│  ├─ supabase/
│  │  ├─ client.ts server.ts   # browser & server client
│  │  ├─ admin.ts              # service role khusus akun driver
│  │  ├─ proxy.ts              # refresh session
│  │  ├─ env.ts
│  │  └─ database.types.ts
│  ├─ jams/
│  │  ├─ actions.ts            # server actions order & master data
│  │  ├─ queries.ts            # mapper Supabase → model UI
│  │  ├─ server.ts             # initial data provider
│  │  ├─ data.ts               # data demo modul lain
│  │  └─ tariff.ts format.ts   # tarif & format
│  └─ utils.ts                 # cn()
├─ proxy.ts                    # redirect optimistic + refresh cookie
supabase/migrations/           # profiles, helper privat, order, akun driver, RPC driver
driver_app/                    # aplikasi Flutter Android untuk driver
```

## Alur yang bisa dicoba

Karena database dimulai kosong, siapkan master data terlebih dahulu:

1. **Tambah kendaraan** di halaman Kendaraan.
2. **Tambah driver** dan pilih kendaraan tersebut.
3. **Tambah customer** dari halaman Customer atau dialog Buat Order.
4. **Buat order** dari dashboard atau halaman Order → status `Menunggu`.
5. **Validasi** order → `Divalidasi`.
6. **Tugaskan driver** dari detail order atau Dispatch → `Pickup`.
7. **Selesaikan** order: `Pickup → Pengantaran → Selesai`.
8. **Verifikasi pembayaran** atau **konfirmasi setoran COD** di halaman Pembayaran.
9. Cari order dengan tombol pencarian atau `⌘K` / `Ctrl+K`.

Semua aksi menampilkan toast, tercatat di `order_events`, dan tetap ada setelah
halaman di-refresh.

## Batasan saat ini

- Modul Order, customer, driver, kendaraan, dan pembayaran sudah persisten di
  Supabase.
- Aplikasi driver Android sudah memiliki fondasi login, daftar job, detail, dan
  transisi status. Fit to Work, P2H, foto bukti, GPS, cold-chain check, offline
  queue, dan push notification masih tahap berikutnya.
- Modul P2H dan laporan suhu sudah memakai data nyata dari aplikasi driver;
  sebagian grafik laporan masih memakai data demo.
- Export, unduh laporan, dan integrasi eksternal masih simulasi toast.
- Status pembayaran transfer/QRIS dapat diverifikasi langsung oleh Finance
  setelah dana dicek manual; belum ada upload bukti transfer.
- Foto bukti driver disimpan privat di bucket `jams-evidence`. Retensi otomatis
  dan pembersihan file yatim belum dijadwalkan; administrator dapat mengatur
  kebijakan retensi sebelum produksi penuh.
- Akun Super Admin, Operator, dan Finance masih dikelola melalui Supabase
  Dashboard. Akun driver dikelola dari halaman Driver oleh Super Admin.
- Leaked Password Protection belum aktif karena keterbatasan plan Supabase.

## Langkah berikutnya

1. Hubungkan modul P2H, suhu, dan laporan ke tabel Supabase.
2. Tambahkan upload bukti pembayaran (Supabase Storage) dan verifikasi dua langkah.
3. Integrasi peta/rute, WhatsApp OTP/notifikasi, dan batas tarif berbasis jarak nyata.
4. Sinkronisasi offline driver dan strategi retry untuk sinyal buruk.
5. Panel Super Admin untuk mengelola user, role, dan reset password.
