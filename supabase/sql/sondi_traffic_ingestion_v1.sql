begin;

create table public.sondi_traffic_rate_windows (
    window_start timestamptz primary key,
    request_count integer not null default 0
        check (request_count between 0 and 600)
);

alter table public.sondi_traffic_rate_windows
    enable row level security;

alter table public.sondi_traffic_rate_windows
    force row level security;

revoke all on table
    public.sondi_traffic_rate_windows
    from public, anon, authenticated;

grant select,insert,update,delete on table
    public.sondi_traffic_rate_windows
    to service_role;

create or replace function public.sondi_traffic_ingest(
    p_event_id uuid,
    p_event_name text,
    p_source text,
    p_channel text,
    p_section text,
    p_platform text,
    p_user_type text,
    p_campaign_key text default null
)

returns text
language plpgsql
security definer
set search_path = ''

as $function$

declare

    bucket timestamptz :=
        pg_catalog.date_trunc('minute',now());

    accepted integer;
    inserted integer;
    verified_campaign text := null;

begin

    if p_event_id is null or
       p_event_name is null or
       p_source is null or
       p_channel is null or
       p_section is null or
       p_platform is null or
       p_user_type is null
    then
        return 'invalid';
    end if;

    if p_event_name not in (
        'page_view','landing_view'
    ) then
        return 'invalid';
    end if;

    if exists (
        select 1
        from public.sondi_traffic_events
        where event_id = p_event_id
    ) then
        return 'duplicate';
    end if;

    insert into public.sondi_traffic_rate_windows
        as rate (
            window_start,
            request_count
        )

    values (bucket,1)

    on conflict (window_start)

    do update set
        request_count = rate.request_count + 1

    where rate.request_count < 600

    returning request_count into accepted;

    if accepted is null then
        return 'rate_limited';
    end if;

    if p_campaign_key is not null then

        select campaign_key
        into verified_campaign

        from public.sondi_traffic_campaigns

        where campaign_key = p_campaign_key
          and active = true


          and source = p_source

          and p_channel = case

              when source in (
                  'facebook','instagram','youtube',
                  'linkedin','tiktok'
              ) then 'paid_social'

              when source in (
                  'google','bing'
              ) then 'paid_search'

              else 'paid_other'

          end;

    end if;

    insert into public.sondi_traffic_events (
        event_id,
        event_name,
        source,
        channel,
        section,
        platform,
        user_type,
        campaign_key
    )

    values (
        p_event_id,
        p_event_name,
        p_source,
        p_channel,
        p_section,
        p_platform,
        p_user_type,
        verified_campaign
    )

    on conflict (event_id)
        do nothing;

    get diagnostics inserted = row_count;

    if inserted = 0 then
        return 'duplicate';
    end if;

    return 'accepted';

exception

    when check_violation or
         not_null_violation or
         foreign_key_violation
    then
        return 'invalid';

end;

$function$;

revoke all on function
    public.sondi_traffic_ingest(
        uuid,text,text,text,
        text,text,text,text
    )
    from public, anon, authenticated;

grant execute on function
    public.sondi_traffic_ingest(
        uuid,text,text,text,
        text,text,text,text
    )
    to service_role;

create or replace function
    public.sondi_traffic_rate_cleanup()

returns void
language sql
security definer
set search_path = ''

as $function$

    delete from public.sondi_traffic_rate_windows

    where window_start <
        now() - interval '2 days';

$function$;

revoke all on function
    public.sondi_traffic_rate_cleanup()
    from public, anon, authenticated;

grant execute on function
    public.sondi_traffic_rate_cleanup()
    to service_role;

commit;
