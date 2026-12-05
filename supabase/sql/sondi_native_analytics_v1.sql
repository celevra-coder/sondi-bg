begin;

create table if not exists public.sondi_native_analytics_events (
    event_id uuid primary key,
    created_at timestamptz not null default now(),

    event_name text not null check (
        event_name in (
            'map_open',
            'map_layer_select',
            'location_search',
            'depth_analysis_start',
            'depth_analysis_complete',
            'depth_analysis_unavailable',
            'depth_analysis_reopen',
            'borehole_view',
            'mineral_water_view',
            'luna_open',
            'luna_question',
            'forum_view',
            'forum_topic_create',
            'forum_reply',
            'registration_complete',
            'report_download',
            'mobile_open'
        )
    ),

    region text not null default 'unknown' check (
        region in (
            'blagoevgrad','burgas','varna',
            'veliko_tarnovo','vidin','vratsa',
            'gabrovo','dobrich','kardzhali',
            'kyustendil','lovech','montana',
            'pazardzhik','pernik','pleven',
            'plovdiv','razgrad','ruse',
            'silistra','sliven','smolyan',
            'sofia_city','sofia_region',
            'stara_zagora','targovishte',
            'haskovo','shumen','yambol',
            'national','unknown'
        )
    ),

    map_type text check (
        map_type in (
            'geology','groundwater','mineral_water',
            'faults','seismic','boreholes',
            'monitoring','water_abstraction',
            'hydrogeology','soil','terrain','other'
        )
    ),

    interest text check (
        interest in (
            'groundwater','mineral_water','geothermal',
            'drilling','agriculture','geology',
            'research','education','community','other'
        )
    ),

    user_type text not null check (
        user_type in ('guest','registered')
    ),

    section text check (
        section in (
            'home','map','forum','luna',
            'depth_analysis','boreholes',
            'mineral_water','groundwater',
            'knowledge','services','mobile',
            'agriculture','other'
        )
    ),

    platform text not null default 'unknown' check (
        platform in (
            'desktop','mobile_web',
            'android','ios','unknown'
        )
    ),

    outcome text check (
        outcome in (
            'documented','predicted',
            'regional','unavailable'
        )
    ),

    constraint sondi_native_depth_outcome_check
    check (
        case
            when event_name = 'depth_analysis_complete'
                then section is not distinct from 'depth_analysis'
                     and outcome is not null
                     and outcome in ('documented','predicted','regional')

            when event_name = 'depth_analysis_unavailable'
                then section is not distinct from 'depth_analysis'
                     and outcome is not distinct from 'unavailable'

            when event_name in (
                'depth_analysis_start',
                'depth_analysis_reopen'
            )
                then section is not distinct from 'depth_analysis'
                     and outcome is null

            else outcome is null
        end
    )
);

create index if not exists
    sondi_native_analytics_created_idx
    on public.sondi_native_analytics_events (created_at desc);

create index if not exists
    sondi_native_analytics_event_date_idx
    on public.sondi_native_analytics_events (
        event_name, created_at desc
    );

create index if not exists
    sondi_native_analytics_region_date_idx
    on public.sondi_native_analytics_events (
        region, created_at desc
    );

alter table public.sondi_native_analytics_events
    enable row level security;

alter table public.sondi_native_analytics_events
    force row level security;

revoke all on table
    public.sondi_native_analytics_events
    from public, anon, authenticated;

grant select, insert, delete on table
    public.sondi_native_analytics_events
    to service_role;

commit;