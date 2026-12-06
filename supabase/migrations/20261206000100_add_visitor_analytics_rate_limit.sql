-- Rate-limit anonymous visitor tracking without storing raw IP addresses.
create schema if not exists private_hg722_security;

revoke all on schema private_hg722_security from public, anon, authenticated;
grant usage on schema private_hg722_security to service_role;

create table if not exists private_hg722_security.visitor_rate_limits (
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  window_start timestamptz not null,
  request_count integer not null check (request_count >= 1),
  updated_at timestamptz not null default now()
);

alter table private_hg722_security.visitor_rate_limits enable row level security;

revoke all on table private_hg722_security.visitor_rate_limits
  from public, anon, authenticated;
grant all on table private_hg722_security.visitor_rate_limits to service_role;

create or replace function public.consume_visitor_rate_limit(
  p_key_hash text,
  p_window_start timestamptz,
  p_limit integer
)
returns integer
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
  v_request_count integer;
begin
  if p_key_hash !~ '^[0-9a-f]{64}$'
     or p_window_start is null
     or p_limit < 1
     or p_limit > 10000 then
    raise exception 'Invalid rate-limit parameters';
  end if;

  insert into private_hg722_security.visitor_rate_limits as existing (
    key_hash, window_start, request_count, updated_at
  )
  values (p_key_hash, p_window_start, 1, now())
  on conflict (key_hash) do update
  set
    window_start = case
      when existing.window_start < excluded.window_start then excluded.window_start
      else existing.window_start
    end,
    request_count = case
      when existing.window_start < excluded.window_start then 1
      when existing.window_start = excluded.window_start then existing.request_count + 1
      else existing.request_count
    end,
    updated_at = now()
  returning request_count into v_request_count;

  return v_request_count;
end;
$function$;

revoke all on function public.consume_visitor_rate_limit(text, timestamptz, integer)
  from public, anon, authenticated;
grant execute on function public.consume_visitor_rate_limit(text, timestamptz, integer)
  to service_role;

notify pgrst, 'reload schema';
