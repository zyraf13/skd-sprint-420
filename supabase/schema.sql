-- SKD Sprint 420 — skema opsional untuk Fase 2 (Cloud Sync dengan Supabase)
-- Jalankan di Supabase SQL Editor. Aplikasi Fase 1 bekerja penuh tanpa ini (local-first).

create table study_days (
  day_number int primary key,
  week int not null,
  study_date date not null,
  mode text not null,
  subtests text[] not null,
  title text not null,
  description text not null,
  target_output text not null,
  blocks jsonb not null default '[]',
  completed boolean not null default false
);

create table tryout_records (
  id uuid primary key default gen_random_uuid(),
  taken_at date not null,
  package_name text not null,
  attempt_type text not null check (attempt_type in ('NEW', 'REPEAT')),
  twk int,
  tiu int,
  tkp int,
  total int not null,
  duration_min int not null,
  accuracy_pct numeric(5,2),
  notes text,
  created_at timestamptz default now()
);

create table error_logs (
  id uuid primary key default gen_random_uuid(),
  tryout_id uuid references tryout_records(id) on delete set null,
  subtest text not null check (subtest in ('TWK', 'TIU', 'TKP')),
  topic text not null,
  mistake_code text not null check (mistake_code in ('K', 'C', 'W', 'T')),
  question_summary text not null,
  image_url text,
  quick_trick text not null,
  mastered boolean not null default false,
  review_count int not null default 0,
  created_at timestamptz default now()
);

-- Catatan: aktifkan Row Level Security + policy per-user sebelum dipakai multi-perangkat.
-- alter table study_days enable row level security; (dst.)
