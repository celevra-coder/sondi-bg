begin;

insert into public.sondi_traffic_campaigns (
    campaign_key,campaign_name,source,active
)
values (
    'sondi_fb_20261204',
    'Facebook - SONDI.BG - 04.12.2026',
    'facebook',
    true
)
on conflict (campaign_key) do nothing;

create or replace function public.sondi_traffic_report(
    p_start date,
    p_end date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$

declare

    today date :=
        (now() at time zone 'Europe/Sofia')::date;

    result jsonb;

begin

    if p_start is null or p_end is null
       or p_end <= p_start
       or p_end - p_start > 730
       or p_end > today + 1
    then
        raise exception 'INVALID_REPORT_PERIOD';
    end if;

    with raw_days as (

        select distinct
            (created_at at time zone 'Europe/Sofia')::date as day

        from public.sondi_traffic_events

        where created_at >= (
            p_start::timestamp at time zone 'Europe/Sofia'
        )

        and created_at < (
            p_end::timestamp at time zone 'Europe/Sofia'
        )

    ),

    traffic as (

        select
            d.day,
            d.event_name,
            d.source,
            d.channel,
            d.section,
            d.platform,
            d.user_type,
            d.campaign_key,
            d.event_count

        from public.sondi_traffic_daily d

        where d.day >= p_start
          and d.day < p_end
          and not exists (
              select 1 from raw_days r
              where r.day=d.day
          )

        union all

        select
            (e.created_at at time zone
                'Europe/Sofia')::date,
            e.event_name,
            e.source,
            e.channel,
            e.section,
            e.platform,
            e.user_type,
            coalesce(e.campaign_key,''),
            count(*)

        from public.sondi_traffic_events e

        where e.created_at >= (
            p_start::timestamp
                at time zone 'Europe/Sofia'
        )

        and e.created_at < (
            p_end::timestamp
                at time zone 'Europe/Sofia'
        )

        group by 1,2,3,4,5,6,7,8

    ),

    totals as (

        select
            event_name,
            sum(event_count) as total

        from traffic

        group by event_name

    ),

    daily as (

        select
            day,
            event_name,
            sum(event_count) as total

        from traffic

        group by day,event_name

    ),

    breakdown as (

        select
            'source' as dimension,
            source as key,
            sum(event_count) as total

        from traffic
        where event_name='landing_view'
        group by source

        union all

        select
            'channel',
            channel,
            sum(event_count)

        from traffic
        where event_name='landing_view'
        group by channel

        union all

        select
            'section',
            section,
            sum(event_count)

        from traffic
        where event_name='page_view'
        group by section

        union all

        select
            'platform',
            platform,
            sum(event_count)

        from traffic
        where event_name='page_view'
        group by platform

        union all

        select
            'user_type',
            user_type,
            sum(event_count)

        from traffic
        where event_name='page_view'
        group by user_type

    ),

    campaign_traffic as (

        select
            campaign_key,
            sum(event_count) as own_landings

        from traffic

        where campaign_key <> ''
          and event_name='landing_view'

        group by campaign_key

    ),

    costs as (

        select
            campaign_key,
            sum(spend_cents) as spend_cents,

            case when count(reported_landing_views)=count(*)
                then sum(reported_landing_views)
                else null
            end as reported_landings,

            case when count(reported_link_clicks)=count(*)
                then sum(reported_link_clicks)
                else null
            end as reported_clicks,

            count(*) as cost_days

        from public.sondi_traffic_ad_costs

        where day >= p_start and day < p_end

        group by campaign_key

    ),

    campaigns as (

        select
            c.campaign_key,
            c.campaign_name,
            c.source,
            c.active,

            t.own_landings,

            a.spend_cents,
            a.reported_landings,
            a.reported_clicks,
            a.cost_days

        from public.sondi_traffic_campaigns c

        left join campaign_traffic t
            using (campaign_key)

        left join costs a
            using (campaign_key)

    )

    select jsonb_build_object(

        'start',p_start,
        'end',p_end,

        'totals',coalesce(
            (select jsonb_agg(to_jsonb(t)) from totals t),
            '[]'::jsonb
        ),

        'daily',coalesce(
            (select jsonb_agg(to_jsonb(d)
                order by d.day,d.event_name)
                from daily d),
            '[]'::jsonb
        ),

        'breakdown',coalesce(
            (select jsonb_agg(to_jsonb(b)
                order by b.dimension,b.total desc)
                from breakdown b),
            '[]'::jsonb
        ),

        'campaigns',coalesce(
            (select jsonb_agg(to_jsonb(c))
                from campaigns c),
            '[]'::jsonb
        )

    ) into result;

    return result;

end;

$function$;

revoke all on function
    public.sondi_traffic_report(date,date)
    from public,anon,authenticated;

grant execute on function
    public.sondi_traffic_report(date,date)
    to service_role;

commit;
