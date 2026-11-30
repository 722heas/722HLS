-- AeroGuard / HG-722 — Supabase merkezi kayıt şeması
-- Supabase SQL Editor'da bir kez çalıştırın.
-- Roller: student (varsayılan), instructor, admin.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  role text not null default 'student'
    check (role in ('student', 'instructor', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.exam_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_date timestamptz not null default now(),
  status text not null default 'Tamamlandı'
    check (status in ('Tamamlandı', 'Yarım bırakıldı')),
  total_questions integer not null check (total_questions >= 0),
  answered integer not null check (answered >= 0),
  correct integer not null check (correct >= 0),
  wrong integer not null check (wrong >= 0),
  blank integer not null check (blank >= 0),
  score numeric(5,2) not null check (score between 0 and 100),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  created_at timestamptz not null default now(),
  constraint exam_attempts_answer_totals
    check (answered = correct + wrong and total_questions = answered + blank)
);

create index if not exists exam_attempts_user_date_idx
  on public.exam_attempts (user_id, attempt_date desc);
create index if not exists exam_attempts_date_idx
  on public.exam_attempts (attempt_date desc);
create index if not exists profiles_role_idx
  on public.profiles (role);

-- Güvenli rol kontrolü: RLS politikalarının profiles tablosuna tekrar
-- başvurmasından kaynaklanabilecek özyinelemeyi önler.
create or replace function public.current_user_is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'instructor')
  );
$$;

revoke all on function public.current_user_is_staff() from public;
grant execute on function public.current_user_is_staff() to authenticated;

-- Yeni hesaplar otomatik olarak öğrenci rolüyle açılır.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.exam_attempts enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "Staff can read all profiles" on public.profiles;
create policy "Staff can read all profiles"
  on public.profiles for select to authenticated
  using ((select public.current_user_is_staff()));

drop policy if exists "Users can read own exam attempts" on public.exam_attempts;
create policy "Users can read own exam attempts"
  on public.exam_attempts for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Staff can read all exam attempts" on public.exam_attempts;
create policy "Staff can read all exam attempts"
  on public.exam_attempts for select to authenticated
  using ((select public.current_user_is_staff()));

drop policy if exists "Users can insert own exam attempts" on public.exam_attempts;
create policy "Users can insert own exam attempts"
  on public.exam_attempts for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Tarayıcıdan rol değiştirme, kayıt güncelleme veya silme politikası
-- bilerek tanımlanmadı. Yetkiler yalnızca güvenilir yönetici işlemiyle verilir.

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert on public.exam_attempts to authenticated;
