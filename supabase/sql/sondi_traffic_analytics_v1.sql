begin;

-- SONDI TRAFFIC ANALYTICS V1

create table public.sondi_traffic_campaigns (
    campaign_key text primary key
        check (campaign_key ~ '^[a-z0-9_-]{1,64}$'),

    campaign_name text not null
        check (char_length(campaign_name) between 1 and 200),

    source text not null check (
        source in (
            'facebook','instagram','google','bing',
            'youtube','linkedin','tiktok','chatgpt',
            'other_referral'
        )
    ),

    active boolean not null default true,

    created_at timestamptz not null default now()
);

create table public.sondi_traffic_events (
    event_id uuid primary key,

    created_at timestamptz not null default now(),

    event_name text not null check (
        event_name in (
            'page_view',
            'landing_view'
        )
    ),

    source text not null check (
        source in (
            'facebook','instagram','google','bing',
            'youtube','linkedin','tiktok','chatgpt',
            'meta_unknown','other_referral','internal','direct_or_unknown'
        )
    ),

    channel text not null check (
        channel in (
            'paid_social','paid_search','paid_other',
            'social','organic_search','referral',
            'internal','direct_or_unknown'
        )
    ),

    section text not null check (
        section in (
            'home','map','explore','forum','knowledge',
            'water','drilling','services','mobile',
            'information'
        )
    ),

    platform text not null default 'unknown' check (
        platform in (
            'desktop','mobile_web','tablet','unknown'
        )
    ),

    user_type text not null check (
        user_type in ('guest','registered')
    ),

    campaign_key text references
        public.sondi_traffic_campaigns(campaign_key)
        on delete restrict
);

create index sondi_traffic_events_created_idx
    on public.sondi_traffic_events(created_at);

create index sondi_traffic_events_campaign_idx
    on public.sondi_traffic_events(
        campaign_key, created_at
    );

create table public.sondi_traffic_daily (
    day date not null,

    event_name text not null,
    source text not null,
    channel text not null,
    section text not null,
    platform text not null,
    user_type text not null,
    campaign_key text not null default '',

    event_count bigint not null
        check (event_count >= 0),

    primary key (
        day,event_name,source,channel,
        section,platform,user_type,campaign_key
    )
);

create table public.sondi_traffic_ad_costs (
    day date not null,

    campaign_key text not null references
        public.sondi_traffic_campaigns(campaign_key)
        on delete restrict,

    spend_cents bigint not null default 0
        check (spend_cents >= 0),

    currency text not null default 'EUR'
        check (currency = 'EUR'),

    reported_landing_views bigint
        check (reported_landing_views >= 0),

    reported_link_clicks bigint
        check (reported_link_clicks >= 0),

    reported_impressions bigint
        check (reported_impressions >= 0),

    updated_at timestamptz not null default now(),

    primary key (day,campaign_key)
);

alter table public.sondi_traffic_campaigns
    enable row level security;

alter table public.sondi_traffic_events
    enable row level security;

alter table public.sondi_traffic_daily
    enable row level security;

alter table public.sondi_traffic_ad_costs
    enable row level security;

alter table public.sondi_traffic_campaigns
    force row level security;

alter table public.sondi_traffic_events
    force row level security;

alter table public.sondi_traffic_daily
    force row level security;

alter table public.sondi_traffic_ad_costs
    force row level security;

revoke all on table
    public.sondi_traffic_campaigns,
    public.sondi_traffic_events,
    public.sondi_traffic_daily,
    public.sondi_traffic_ad_costs
    from public, anon, authenticated;

grant select,insert,update on table
    public.sondi_traffic_campaigns
    to service_role;

grant select,insert,delete on table
    public.sondi_traffic_events
    to service_role;

grant select,insert,update on table
    public.sondi_traffic_daily,
    public.sondi_traffic_ad_costs
    to service_role;

create or replace function
    public.sondi_traffic_maintain()

returns void
language plpgsql
security definer
set search_path = ''

as $function$

declare

    current_day date :=
        (now() at time zone 'Europe/Sofia')::date;

    cutoff_day date :=
        current_day - 90;

begin

    perform pg_catalog.pg_advisory_xact_lock(
        72615042
    );

    lock table public.sondi_traffic_events
        in share row exclusive mode;

    insert into public.sondi_traffic_daily (
        day,
        event_name,
        source,
        channel,
        section,
        platform,
        user_type,
        campaign_key,
        event_count
    )

    select
        (created_at at time zone 'Europe/Sofia')::date,
        event_name,
        source,
        channel,
        section,
        platform,
        user_type,
        coalesce(campaign_key,''),
        count(*)

    from public.sondi_traffic_events

    where
        (created_at at time zone 'Europe/Sofia')::date
            < current_day

    group by 1,2,3,4,5,6,7,8

    on conflict (
        day,event_name,source,channel,
        section,platform,user_type,campaign_key
    )

    do update set
        event_count = excluded.event_count;

    delete from public.sondi_traffic_events
    where
        (created_at at time zone 'Europe/Sofia')::date
            < cutoff_day;

end;

$function$;

revoke all on function
    public.sondi_traffic_maintain()
    from public, anon, authenticated;

grant execute on function
    public.sondi_traffic_maintain()
    to service_role;

-- Cron activation is intentionally deferred
-- until database validation is completed.

commit;
