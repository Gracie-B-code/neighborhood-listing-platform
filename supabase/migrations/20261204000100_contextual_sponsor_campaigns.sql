create or replace function public.sponsor_zip_coverage_is_valid(zip_codes text[])
returns boolean
language sql
immutable
parallel safe
set search_path = ''
as $$
  select
    pg_catalog.cardinality(zip_codes) between 1 and 50
    and pg_catalog.array_position(zip_codes, null) is null
    and (
      select pg_catalog.count(*) = pg_catalog.cardinality(zip_codes)
      from pg_catalog.unnest(zip_codes) as zip_entries(zip_code)
      where zip_entries.zip_code ~ '^[0-9]{5}$'
    )
    and (
      select pg_catalog.count(distinct zip_entries.zip_code) = pg_catalog.cardinality(zip_codes)
      from pg_catalog.unnest(zip_codes) as zip_entries(zip_code)
    )
$$;

revoke all on function public.sponsor_zip_coverage_is_valid(text[])
  from public, anon, authenticated;
grant execute on function public.sponsor_zip_coverage_is_valid(text[])
  to service_role;

create table public.sponsor_campaigns (
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null references public.sponsors (id) on delete cascade,
  placement text not null check (placement in ('property_listing')),
  approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected')),
  is_active boolean not null default false,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  primary_zip_code text not null check (primary_zip_code ~ '^[0-9]{5}$'),
  coverage_zip_codes text[] not null,
  priority integer not null default 0 check (priority between -1000 and 1000),
  internal_notes text check (internal_notes is null or char_length(internal_notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at < ends_at),
  check (primary_zip_code = any (coverage_zip_codes)),
  check (public.sponsor_zip_coverage_is_valid(coverage_zip_codes))
);

create trigger sponsor_campaigns_touch_updated_at
  before update on public.sponsor_campaigns
  for each row execute function public.touch_updated_at();

alter table public.sponsor_campaigns enable row level security;

revoke all on public.sponsor_campaigns from public, anon, authenticated;
grant select (
  id, sponsor_id, placement, approval_status, is_active, starts_at, ends_at,
  primary_zip_code, coverage_zip_codes, priority, created_at, updated_at
) on public.sponsor_campaigns to anon, authenticated;

create policy "Public can read approved active campaigns for active sponsors"
  on public.sponsor_campaigns for select to anon, authenticated
  using (
    approval_status = 'approved'
    and is_active
    and placement = 'property_listing'
    and starts_at <= now()
    and ends_at > now()
    and exists (
      select 1
      from public.sponsors sponsor
      where sponsor.id = sponsor_campaigns.sponsor_id
        and sponsor.status = 'active'
    )
  );

grant all on public.sponsor_campaigns to service_role;

create table public.sponsor_impressions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.sponsor_campaigns (id) on delete cascade,
  sponsor_id uuid not null references public.sponsors (id) on delete cascade,
  placement text not null check (placement in ('property_listing')),
  page_context text not null check (page_context in ('property_results')),
  occurred_at timestamptz not null default now()
);

alter table public.sponsor_impressions enable row level security;

revoke all on public.sponsor_impressions from public, anon, authenticated;
grant insert (campaign_id, sponsor_id, placement, page_context)
  on public.sponsor_impressions to anon, authenticated;

create policy "Public can record eligible sponsor impressions"
  on public.sponsor_impressions for insert to anon, authenticated
  with check (
    placement = 'property_listing'
    and page_context = 'property_results'
    and exists (
      select 1
      from public.sponsor_campaigns campaign
      join public.sponsors sponsor on sponsor.id = campaign.sponsor_id
      where campaign.id = sponsor_impressions.campaign_id
        and campaign.sponsor_id = sponsor_impressions.sponsor_id
        and campaign.placement = sponsor_impressions.placement
        and campaign.approval_status = 'approved'
        and campaign.is_active
        and campaign.starts_at <= now()
        and campaign.ends_at > now()
        and sponsor.status = 'active'
    )
  );

grant all on public.sponsor_impressions to service_role;
