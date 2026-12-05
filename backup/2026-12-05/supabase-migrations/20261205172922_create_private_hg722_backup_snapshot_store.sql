-- Private in-database snapshot store for HG 722.
-- Applied to project iolwuuvevuzvjzgerhwr on 2026-12-05.
-- Note: this is an internal recovery snapshot, not an off-site backup.

create schema if not exists private_hg722_backup;
revoke all on schema private_hg722_backup from public, anon, authenticated;
grant usage on schema private_hg722_backup to service_role;

create table if not exists private_hg722_backup.snapshots (
  snapshot_id uuid primary key default gen_random_uuid(),
  label text not null,
  captured_at timestamptz not null default now(),
  project_ref text not null,
  payload jsonb not null,
  row_counts jsonb not null
);
alter table private_hg722_backup.snapshots enable row level security;
revoke all on table private_hg722_backup.snapshots from public, anon, authenticated;
grant select, insert on table private_hg722_backup.snapshots to service_role;
