begin;

create extension if not exists pg_cron;

select cron.schedule(
    'sondi-traffic-daily-maintenance',
    '45 2 * * *',
    'select public.sondi_traffic_maintain();'
);

select cron.schedule(
    'sondi-traffic-rate-cleanup',
    '55 2 * * *',
    'select public.sondi_traffic_rate_cleanup();'
);

commit;
