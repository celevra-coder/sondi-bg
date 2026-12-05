begin;

create table if not exists public.sondi_analytics_rate_windows (
    window_start timestamptz primary key,
    request_count integer not null default 0
);

alter table public.sondi_analytics_rate_windows
    enable row level security;

alter table public.sondi_analytics_rate_windows
    force row level security;

revoke all on table public.sondi_analytics_rate_windows
    from public, anon, authenticated;

create or replace function public.sondi_analytics_reserve_event()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
    bucket timestamptz :=
        pg_catalog.date_trunc('minute', now());
    accepted integer;
begin
    insert into public.sondi_analytics_rate_windows
        as rate (window_start, request_count)
    values (bucket, 1)
    on conflict (window_start)
    do update
        set request_count = rate.request_count + 1
        where rate.request_count < 600
    returning request_count into accepted;

    return accepted is not null;
end;
$function$;

revoke all on function
    public.sondi_analytics_reserve_event()
    from public, anon, authenticated;

grant execute on function
    public.sondi_analytics_reserve_event()
    to service_role;

select cron.schedule(
    'sondi-analytics-rate-cleanup',
    '30 2 * * *',
    'delete from public.sondi_analytics_rate_windows
     where window_start < now() - interval ''2 days'';'
);

commit;

select
    to_regclass(
        'public.sondi_analytics_rate_windows'
    ) is not null as rate_table_ready,

    to_regprocedure(
        'public.sondi_analytics_reserve_event()'
    ) is not null as rate_function_ready,

    exists (
        select 1 from cron.job
        where jobname = 'sondi-analytics-rate-cleanup'
        and active = true
    ) as cleanup_active;