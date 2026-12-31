-- Jalankan seluruh SQL ini di Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Aman dijalankan ulang (tidak menghapus data jadwal yang sudah ada!)

-- 1. Tabel utama trip (pengaturan & metadata perjalanan)
create table if not exists public.trips (
  trip_code text primary key,
  title text not null default 'Liburan Kuching 4H3M',
  motorbike_days jsonb not null default '{"1":true,"2":true,"3":false,"4":false}'::jsonb,
  exchange_rate numeric not null default 3600,
  optional_bike_cost_myr numeric not null default 0,
  partner_names jsonb not null default '{"me":"Aku","partner":"Pasangan"}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.trips
  add column if not exists partner_names jsonb not null default '{"me":"Aku","partner":"Pasangan"}'::jsonb;

-- 2. Tabel per-baris agenda
create table if not exists public.itinerary_items (
  id text not null,
  trip_code text not null references public.trips(trip_code) on delete cascade,
  day smallint not null check (day between 1 and 4),
  place_id text not null,
  title text not null,
  start_time text not null,
  end_time text not null,
  duration_min integer not null default 60,
  notes text not null default '',
  cost_min_myr numeric not null default 0,
  cost_max_myr numeric not null default 0,
  cost_category text not null default 'none' check (cost_category in ('food', 'activity', 'souvenir', 'transport', 'none')),
  original_transport_myr numeric not null default 0,
  transport_mode_label text,
  transport_covered_by_motor boolean not null default false,
  is_fixed_anchor boolean not null default false,
  status text not null default 'upcoming' check (status in ('upcoming', 'done', 'disrupted')),
  actual_spend_myr numeric,
  paid_by text check (paid_by in ('me', 'partner')),
  custom_maps_url text,
  replaced_from_title text,
  updated_at timestamptz not null default now(),
  primary key (trip_code, id)
);

alter table public.itinerary_items
  add column if not exists paid_by text check (paid_by in ('me', 'partner'));

alter table public.itinerary_items
  add column if not exists custom_maps_url text;

create index if not exists idx_itinerary_items_trip_day
  on public.itinerary_items (trip_code, day, start_time);

-- 3. Tabel riwayat perubahan (audit log setiap aksi user)
create table if not exists public.trip_activity_logs (
  id uuid primary key default gen_random_uuid(),
  trip_code text not null references public.trips(trip_code) on delete cascade,
  action text not null,
  summary text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_trip_logs_trip_time
  on public.trip_activity_logs (trip_code, created_at desc);

-- 4. Tabel checklist barang & dokumen wajib Kuching (sync 2 HP)
create table if not exists public.trip_checklist_items (
  id text not null,
  trip_code text not null references public.trips(trip_code) on delete cascade,
  label text not null,
  category text not null default 'umum' check (category in ('dokumen', 'bengoh', 'gadget', 'keuangan', 'umum')),
  checked boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (trip_code, id)
);

-- Trigger otomatis update kolom updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_trips_updated_at on public.trips;
create trigger trg_trips_updated_at
  before update on public.trips
  for each row execute function public.set_updated_at();

drop trigger if exists trg_itinerary_items_updated_at on public.itinerary_items;
create trigger trg_itinerary_items_updated_at
  before update on public.itinerary_items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_trip_checklist_updated_at on public.trip_checklist_items;
create trigger trg_trip_checklist_updated_at
  before update on public.trip_checklist_items
  for each row execute function public.set_updated_at();

-- Row Level Security (RLS)
alter table public.trips enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.trip_activity_logs enable row level security;
alter table public.trip_checklist_items enable row level security;

drop policy if exists "Allow all trips" on public.trips;
create policy "Allow all trips"
  on public.trips for all
  using (true) with check (true);

drop policy if exists "Allow all itinerary_items" on public.itinerary_items;
create policy "Allow all itinerary_items"
  on public.itinerary_items for all
  using (true) with check (true);

drop policy if exists "Allow all trip_activity_logs" on public.trip_activity_logs;
create policy "Allow all trip_activity_logs"
  on public.trip_activity_logs for all
  using (true) with check (true);

drop policy if exists "Allow all trip_checklist_items" on public.trip_checklist_items;
create policy "Allow all trip_checklist_items"
  on public.trip_checklist_items for all
  using (true) with check (true);

-- Aktifkan Supabase Realtime untuk sinkronisasi live 2 HP
do $$
begin
  alter publication supabase_realtime add table public.trips;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.itinerary_items;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.trip_activity_logs;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.trip_checklist_items;
exception when duplicate_object then null;
end $$;
