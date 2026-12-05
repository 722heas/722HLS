-- HG 722 maintenance mode state. The Edge Function is the only reader/writer.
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
values (true, false)
on conflict (id) do nothing;
