-- ============================================================
-- BintangAuto Hybrid Cloud — PT Bintang Jaya
-- Skrip Schema Database PostgreSQL + RBAC RLS + Seed Data
-- (Idempotent: aman dijalankan berulang kali di Supabase SQL Editor)
-- Penyusun: Muhamad Bintang Razana (241011701206)
-- ============================================================

create extension if not exists "pgcrypto";

-- 1. Tabel Profiles (RBAC: manager vs staff)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default 'Pengguna BintangAuto',
  role text not null default 'staff' check (role in ('manager', 'staff')),
  branch text not null default 'Jakarta Pusat',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles readable by authenticated users" on public.profiles;
create policy "Profiles readable by authenticated users"
  on public.profiles for select to authenticated using (true);

drop policy if exists "Users can upsert own profile" on public.profiles;
create policy "Users can upsert own profile"
  on public.profiles for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated using (auth.uid() = id);

-- Trigger otomatis buat profile saat user daftar via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, branch)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', 'Pengguna BintangAuto'),
    coalesce(new.raw_user_meta_data->>'role', 'staff'),
    coalesce(new.raw_user_meta_data->>'branch', 'Jakarta Pusat')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper cek apakah user saat ini adalah manager
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'manager'
  );
$$;

-- 2. Tabel Stok Unit Kendaraan (vehicles)
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  vin text unique not null,
  model text not null,
  branch text not null,
  price bigint not null check (price >= 0),
  status text not null default 'Tersedia' check (status in ('Tersedia', 'Booking/SPK', 'Terjual', 'Mutasi')),
  sync_status text not null default 'SYNCED' check (sync_status in ('SYNCED', 'QUEUED_EDGE')),
  created_at timestamptz not null default now()
);

alter table public.vehicles enable row level security;

drop policy if exists "Vehicles readable by authenticated" on public.vehicles;
create policy "Vehicles readable by authenticated"
  on public.vehicles for select to authenticated using (true);

drop policy if exists "Vehicles insertable by authenticated" on public.vehicles;
create policy "Vehicles insertable by authenticated"
  on public.vehicles for insert to authenticated with check (true);

drop policy if exists "Vehicles updatable by authenticated" on public.vehicles;
create policy "Vehicles updatable by authenticated"
  on public.vehicles for update to authenticated using (true);

drop policy if exists "Vehicles deletable by manager only" on public.vehicles;
create policy "Vehicles deletable by manager only"
  on public.vehicles for delete to authenticated using (public.is_manager());

-- 3. Tabel Penjualan & SPK (sales_spk)
create table if not exists public.sales_spk (
  id uuid primary key default gen_random_uuid(),
  spk_number text unique not null,
  customer_name text not null,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  vehicle_model text not null,
  branch text not null,
  payment_method text not null check (payment_method in ('Cash Keras', 'Kredit Leasing', 'DP Booking')),
  amount bigint not null check (amount >= 0),
  status text not null check (status in ('Lunas', 'Proses Leasing', 'SPK Baru')),
  sync_status text not null default 'SYNCED' check (sync_status in ('SYNCED', 'QUEUED_EDGE')),
  created_at timestamptz not null default now()
);

alter table public.sales_spk enable row level security;

drop policy if exists "Sales readable by authenticated" on public.sales_spk;
create policy "Sales readable by authenticated"
  on public.sales_spk for select to authenticated using (true);

drop policy if exists "Sales insertable by authenticated" on public.sales_spk;
create policy "Sales insertable by authenticated"
  on public.sales_spk for insert to authenticated with check (true);

drop policy if exists "Sales updatable by authenticated" on public.sales_spk;
create policy "Sales updatable by authenticated"
  on public.sales_spk for update to authenticated using (true);

-- 4. Tabel Keuangan & Rekonsiliasi (finance_ledger)
create table if not exists public.finance_ledger (
  id uuid primary key default gen_random_uuid(),
  journal_code text unique not null,
  tx_date date not null default current_date,
  branch text not null,
  description text not null,
  tx_type text not null check (tx_type in ('Masuk', 'Keluar')),
  amount bigint not null check (amount >= 0),
  reconciled boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.finance_ledger enable row level security;

drop policy if exists "Finance readable by authenticated" on public.finance_ledger;
create policy "Finance readable by authenticated"
  on public.finance_ledger for select to authenticated using (true);

drop policy if exists "Finance insertable by authenticated" on public.finance_ledger;
create policy "Finance insertable by authenticated"
  on public.finance_ledger for insert to authenticated with check (true);

drop policy if exists "Finance updatable by manager only" on public.finance_ledger;
create policy "Finance updatable by manager only"
  on public.finance_ledger for update to authenticated using (public.is_manager());

drop policy if exists "Finance deletable by manager only" on public.finance_ledger;
create policy "Finance deletable by manager only"
  on public.finance_ledger for delete to authenticated using (public.is_manager());

-- 5. Tabel Audit Log Sinkronisasi Hybrid (hybrid_sync_logs)
create table if not exists public.hybrid_sync_logs (
  id uuid primary key default gen_random_uuid(),
  node_name text not null,
  module_name text not null,
  activity text not null,
  latency_ms integer not null default 40,
  status text not null default 'SYNCED' check (status in ('SYNCED', 'QUEUED_EDGE')),
  created_at timestamptz not null default now()
);

alter table public.hybrid_sync_logs enable row level security;

drop policy if exists "Sync logs readable by authenticated" on public.hybrid_sync_logs;
create policy "Sync logs readable by authenticated"
  on public.hybrid_sync_logs for select to authenticated using (true);

drop policy if exists "Sync logs insertable by authenticated" on public.hybrid_sync_logs;
create policy "Sync logs insertable by authenticated"
  on public.hybrid_sync_logs for insert to authenticated with check (true);

drop policy if exists "Sync logs updatable by authenticated" on public.hybrid_sync_logs;
create policy "Sync logs updatable by authenticated"
  on public.hybrid_sync_logs for update to authenticated using (true);

-- Aktifkan Realtime untuk sinkronisasi antar cabang (aman jika sudah aktif)
do $$
begin
  alter publication supabase_realtime add table public.vehicles;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.sales_spk;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.finance_ledger;
exception when duplicate_object then null;
end $$;

-- ============================================================
-- SEED DATA AWAL PT BINTANG JAYA
-- ============================================================
insert into public.vehicles (vin, model, branch, price, status, sync_status) values
  ('MHF-BJ-2026-01', 'Fortuner 2.8 GR Sport', 'Jakarta Pusat', 645000000, 'Tersedia', 'SYNCED'),
  ('MHF-BJ-2026-02', 'Innova Zenix Hybrid V', 'Bekasi', 542000000, 'Tersedia', 'SYNCED'),
  ('MHF-BJ-2026-03', 'Brio RS Urbanite CVT', 'Tangerang', 248000000, 'Terjual', 'SYNCED'),
  ('MHF-BJ-2026-04', 'HR-V SE Turbo 2026', 'Bandung', 418000000, 'Booking/SPK', 'SYNCED'),
  ('MHF-BJ-2026-05', 'Avanza Veloz Q TSS', 'Jakarta Pusat', 325000000, 'Tersedia', 'SYNCED'),
  ('MHF-BJ-2026-06', 'Xpander Ultimate CVT', 'Bekasi', 318000000, 'Tersedia', 'SYNCED')
on conflict (vin) do nothing;

insert into public.sales_spk (spk_number, customer_name, vehicle_id, vehicle_model, branch, payment_method, amount, status, sync_status)
select 'SPK-2026-081', 'Andi Wijaya', id, 'Brio RS Urbanite CVT', 'Tangerang', 'Cash Keras', 248000000, 'Lunas', 'SYNCED'
from public.vehicles where vin = 'MHF-BJ-2026-03'
on conflict (spk_number) do nothing;

insert into public.sales_spk (spk_number, customer_name, vehicle_id, vehicle_model, branch, payment_method, amount, status, sync_status)
select 'SPK-2026-082', 'CV Karya Mandiri', id, 'HR-V SE Turbo 2026', 'Bandung', 'Kredit Leasing', 418000000, 'Proses Leasing', 'SYNCED'
from public.vehicles where vin = 'MHF-BJ-2026-04'
on conflict (spk_number) do nothing;

insert into public.finance_ledger (journal_code, tx_date, branch, description, tx_type, amount, reconciled) values
  ('JRN-901', '2026-12-01', 'Tangerang', 'Pelunasan SPK-2026-081 (Brio RS Urbanite CVT)', 'Masuk', 248000000, true),
  ('JRN-902', '2026-12-02', 'Bandung', 'DP 25% SPK-2026-082 (HR-V SE Turbo 2026)', 'Masuk', 104500000, true),
  ('JRN-903', '2026-12-03', 'Jakarta Pusat', 'Restok 2 Unit ATPM & Biaya Ekspedisi', 'Keluar', 185000000, false)
on conflict (journal_code) do nothing;

insert into public.hybrid_sync_logs (node_name, module_name, activity, latency_ms, status)
select 'Edge TNG-03', 'Sales -> Stock -> Finance', 'SPK-2026-081 Lunas memicu potong stok & jurnal kas Rp 248 Jt', 38, 'SYNCED'
where not exists (select 1 from public.hybrid_sync_logs where activity like 'SPK-2026-081%');

insert into public.hybrid_sync_logs (node_name, module_name, activity, latency_ms, status)
select 'Edge BDG-04', 'Sales -> Stock -> Finance', 'SPK-2026-082 Booking mengunci stok & catat DP Rp 104,5 Jt', 44, 'SYNCED'
where not exists (select 1 from public.hybrid_sync_logs where activity like 'SPK-2026-082%');

insert into public.hybrid_sync_logs (node_name, module_name, activity, latency_ms, status)
select 'Edge JKT-01', 'Finance Ledger', 'Input jurnal restok unit ATPM Jakarta Pusat', 36, 'SYNCED'
where not exists (select 1 from public.hybrid_sync_logs where activity like 'Input jurnal restok%');
