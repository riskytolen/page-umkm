-- Pisahkan penambahan nilai enum ke migrasi tersendiri.
-- PostgreSQL tidak mengizinkan nilai enum baru dipakai pada transaksi yang sama.

alter type public.app_role add value if not exists 'driver';
