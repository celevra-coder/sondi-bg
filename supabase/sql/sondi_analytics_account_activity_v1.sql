begin;

create or replace function public.sondi_analytics_account_activity(
    p_start date,
    p_end date
)
returns table (
    day date,
    registrations bigint,
    forum_topics bigint,
    forum_replies bigint
)
language sql
stable
security definer
set search_path = ''
as $function$

with days as (
    select d::date as activity_day
    from pg_catalog.generate_series(
        p_start::timestamp,
        (p_end - 1)::timestamp,
        interval '1 day'
    ) d
    where p_end > p_start
      and p_end - p_start <= 181
),
registrations as (
    select
        (u.created_at at time zone 'Europe/Sofia')::date as d,
        count(*) as total
    from auth.users u
    where u.created_at >=
        (p_start::timestamp at time zone 'Europe/Sofia')
      and u.created_at <
        (p_end::timestamp at time zone 'Europe/Sofia')
      and not exists (
          select 1
          from public.admin_users a
          where a.user_id = u.id
      )
    group by 1
),
topics as (
    select
        (t.created_at at time zone 'Europe/Sofia')::date as d,
        count(*) as total
    from public.forum_topics t
    where t.created_at >=
        (p_start::timestamp at time zone 'Europe/Sofia')
      and t.created_at <
        (p_end::timestamp at time zone 'Europe/Sofia')
      and not exists (
          select 1
          from public.admin_users a
          where a.user_id = t.author_id
      )
    group by 1
),
replies as (
    select
        (p.created_at at time zone 'Europe/Sofia')::date as d,
        count(*) as total
    from public.forum_posts p
    where p.created_at >=
        (p_start::timestamp at time zone 'Europe/Sofia')
      and p.created_at <
        (p_end::timestamp at time zone 'Europe/Sofia')
      and not exists (
          select 1
          from public.admin_users a
          where a.user_id = p.author_id
      )
    group by 1
)
select
    days.activity_day,
    coalesce(registrations.total,0),
    coalesce(topics.total,0),
    coalesce(replies.total,0)
from days
left join registrations
    on registrations.d = days.activity_day
left join topics
    on topics.d = days.activity_day
left join replies
    on replies.d = days.activity_day
order by days.activity_day;

$function$;

revoke all on function
    public.sondi_analytics_account_activity(date,date)
    from public, anon, authenticated;

grant execute on function
    public.sondi_analytics_account_activity(date,date)
    to service_role;

commit;

select *
from public.sondi_analytics_account_activity(
    (now() at time zone 'Europe/Sofia')::date - 7,
    (now() at time zone 'Europe/Sofia')::date + 1
);