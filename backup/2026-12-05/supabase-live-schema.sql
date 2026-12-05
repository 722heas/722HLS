-- HG 722 live Supabase public schema snapshot
-- Captured: 2026-12-05
-- Project: iolwuuvevuzvjzgerhwr
-- PostgreSQL 17
-- Review before applying to a different Supabase project.

create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id text not null check (char_length(question_id) <= 80),
  question_text text not null check (char_length(question_text) between 1 and 4000),
  reason text not null check (char_length(reason) between 1 and 80),
  details text not null default '' check (char_length(details) <= 1200),
  status text not null default 'new'
    check (status in ('new','reviewing','resolved','dismissed')),
  admin_note text not null default '' check (char_length(admin_note) <= 1200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists question_reports_created_at_idx
  on public.question_reports (created_at desc);
create index if not exists question_reports_status_idx
  on public.question_reports (status, created_at desc);
alter table public.question_reports enable row level security;
drop policy if exists "Anyone can submit question reports" on public.question_reports;
create policy "Anyone can submit question reports"
  on public.question_reports for insert to anon, authenticated with check (true);
drop policy if exists "Only site admin can read question reports" on public.question_reports;
create policy "Only site admin can read question reports"
  on public.question_reports for select to authenticated
  using ((auth.jwt() ->> 'email') = '722heas@gmail.com');
drop policy if exists "Only site admin can update question reports" on public.question_reports;
create policy "Only site admin can update question reports"
  on public.question_reports for update to authenticated
  using ((auth.jwt() ->> 'email') = '722heas@gmail.com')
  with check ((auth.jwt() ->> 'email') = '722heas@gmail.com');

create table if not exists public.visitor_sessions (
  session_id uuid primary key,
  visitor_id uuid not null,
  visit_date date not null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists visitor_sessions_last_seen_idx
  on public.visitor_sessions (last_seen_at desc);
create index if not exists visitor_sessions_visit_date_idx
  on public.visitor_sessions (visit_date);
alter table public.visitor_sessions enable row level security;

create table if not exists public.visitor_daily_uniques (
  visitor_id uuid not null,
  visit_date date not null,
  first_seen_at timestamptz not null default now(),
  primary key (visitor_id, visit_date)
);
create index if not exists visitor_daily_uniques_visit_date_idx
  on public.visitor_daily_uniques (visit_date);
alter table public.visitor_daily_uniques enable row level security;

create table if not exists public.maintenance_control (
  id boolean primary key default true check (id = true),
  enabled boolean not null default false,
  title text not null default 'Bakım ve güncelleme çalışması',
  message text not null default 'Daha iyi bir HG 722 deneyimi için çalışmalarımız devam ediyor. Uygulamamız kısa süreliğine hizmet dışıdır. Çalışmalar tamamlandığında yeniden erişime açılacaktır. Anlayışınız için teşekkür ederiz.',
  updated_at timestamptz not null default now()
);
alter table public.maintenance_control enable row level security;
revoke all on table public.maintenance_control from anon, authenticated;
grant all on table public.maintenance_control to service_role;
insert into public.maintenance_control (id, enabled)
values (true, false) on conflict (id) do nothing;

-- visitor_sessions and visitor_daily_uniques had RLS enabled and no public
-- policies at snapshot time. Their access is mediated by service-role Edge Functions.
