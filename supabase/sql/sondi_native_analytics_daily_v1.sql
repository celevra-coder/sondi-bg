begin;

create table if not exists public.sondi_native_analytics_daily (
    day date not null,
    event_name text not null,
    region text not null,
    map_type text not null,
    interest text not null,
    user_type text not null,
    section text not null,
    platform text not null,
    outcome text not null,
    event_count bigint not null check (event_count >= 0),

    primary key (
        day, event_name, region, map_type,
        interest, user_type, section,
        platform, outcome
    )
);

alter table public.sondi_native_analytics_daily
    enable row level security;

alter table public.sondi_native_analytics_daily
    force row level security;

revoke all on table
    public.sondi_native_analytics_daily
    from public, anon, authenticated;

grant select, insert, update, delete on table
    public.sondi_native_analytics_daily
    to service_role;

create or replace function public.sondi_native_analytics_maintain()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
    cutoff_day date :=
        (now() at time zone 'Europe/Sofia')::date - 90;
    current_day date :=
        (now() at time zone 'Europe/Sofia')::date;
begin

    perform pg_catalog.pg_advisory_xact_lock(72615041);

    lock table public.sondi_native_analytics_events
        in share row exclusive mode;

    insert into public.sondi_native_analytics_daily (
        day,
        event_name,
        region,
        map_type,
        interest,
        user_type,
        section,
        platform,
        outcome,
        event_count
    )
    select
        (created_at at time zone 'Europe/Sofia')::date,
        event_name,
        region,
        coalesce(map_type,''),
        coalesce(interest,''),
        user_type,
        coalesce(section,''),
        platform,
        coalesce(outcome,''),
        count(*)
    from public.sondi_native_analytics_events
    where (created_at at time zone 'Europe/Sofia')::date
        < current_day
    group by 1,2,3,4,5,6,7,8,9

    on conflict (
        day,event_name,region,map_type,
        interest,user_type,section,platform,outcome
    )
    do update set
        event_count = excluded.event_count;

    delete from public.sondi_native_analytics_events
    where (created_at at time zone 'Europe/Sofia')::date
        < cutoff_day;

end;
$function$;

revoke all on function
    public.sondi_native_analytics_maintain()
    from public, anon, authenticated;

grant execute on function
    public.sondi_native_analytics_maintain()
    to service_role;

create extension if not exists pg_cron;

select cron.schedule(
    'sondi-native-analytics-daily',
    '15 2 * * *',
    'select public.sondi_native_analytics_maintain();'
);

select public.sondi_native_analytics_maintain();

commit;

select
    to_regclass(
        'public.sondi_native_analytics_events'
    ) is not null as events_table_ready,

    to_regclass(
        'public.sondi_native_analytics_daily'
    ) is not null as daily_table_ready,

    to_regprocedure(
        'public.sondi_native_analytics_maintain()'
    ) is not null as maintenance_ready,

    exists (
        select 1
        from cron.job
        where jobname = 'sondi-native-analytics-daily'
        and active = true
    ) as daily_cron_active;