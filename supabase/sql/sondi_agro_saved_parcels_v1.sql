begin;

create schema if not exists extensions;
create extension if not exists postgis with schema extensions;

create table public.sondi_agro_saved_parcels (
    id uuid primary key default gen_random_uuid(),

    user_id uuid not null default auth.uid()
        references auth.users(id) on delete cascade,

    name text not null
        check (char_length(btrim(name)) between 1 and 120),

    cadnum text,

    feature_id bigint,

    geometry_source text not null
        check (geometry_source in (
            'CADASTRE',
            'AGRICULTURAL_CAMPAIGN_2025',
            'USER_DRAWN'
        )),

    geometry jsonb not null
        check (
            jsonb_typeof(geometry) = 'object'
            and geometry->>'type' in ('Polygon','MultiPolygon')
            and octet_length(geometry::text) <= 2000000
        ),

    area_m2 double precision not null
        check (area_m2 > 0),

    purpose text,

    created_at timestamptz not null default now(),

    updated_at timestamptz not null default now(),

    check (
        (geometry_source = 'CADASTRE'
         and cadnum is not null
         and cadnum ~ '^[0-9]{5}(\.[0-9]{1,10}){2}$'
         and feature_id is null)
        or
        (geometry_source = 'AGRICULTURAL_CAMPAIGN_2025'
         and feature_id is not null
         and feature_id > 0
         and cadnum is null)
        or
        (geometry_source = 'USER_DRAWN'
         and cadnum is null
         and feature_id is null)
    )
);

create index sondi_agro_saved_owner_idx
on public.sondi_agro_saved_parcels
(user_id, created_at desc);

alter table public.sondi_agro_saved_parcels
enable row level security;

alter table public.sondi_agro_saved_parcels
force row level security;

revoke all on public.sondi_agro_saved_parcels
from public, anon, authenticated;

grant select, insert, update, delete
on public.sondi_agro_saved_parcels
to authenticated;

create policy agro_read_own
on public.sondi_agro_saved_parcels
for select to authenticated
using ((select auth.uid()) = user_id);

create policy agro_insert_own
on public.sondi_agro_saved_parcels
for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy agro_update_own
on public.sondi_agro_saved_parcels
for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy agro_delete_own
on public.sondi_agro_saved_parcels
for delete to authenticated
using ((select auth.uid()) = user_id);

create function public.sondi_agro_validate_saved_geometry()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, extensions, public
as $$
declare
    g geometry;
begin
    new.name := btrim(new.name);

    if tg_op = 'UPDATE' then
        if new.user_id is distinct from old.user_id
           or new.id is distinct from old.id then
            raise exception 'Immutable parcel ownership';
        end if;

        new.created_at := old.created_at;
    end if;

    g := ST_SetSRID(
        ST_GeomFromGeoJSON(new.geometry::text),4326
    );

    if g is null
       or ST_IsEmpty(g)
       or not ST_IsValid(g)
       or ST_NDims(g) <> 2
       or ST_NPoints(g) > 100000
       or ST_GeometryType(g) not in (
           'ST_Polygon','ST_MultiPolygon'
       )
       or not ST_CoveredBy(
           g, ST_MakeEnvelope(22,41,29,45,4326)
       ) then
        raise exception 'Invalid parcel geometry';
    end if;

    new.area_m2 := ST_Area(g::geography);

    if new.area_m2 <= 1 then
        raise exception 'Parcel area too small';
    end if;

    new.updated_at := now();

    return new;
end;
$$;

create trigger sondi_agro_saved_geometry_guard
before insert or update
on public.sondi_agro_saved_parcels
for each row
execute function public.sondi_agro_validate_saved_geometry();

commit;