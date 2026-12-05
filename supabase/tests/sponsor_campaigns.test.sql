begin;

select plan(6);

set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);

select is(
  (
    select count(*)::integer
    from public.sponsor_campaigns
    where approval_status = 'approved'
      and is_active
      and sponsor_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
  ),
  1,
  'anonymous readers can see approved active campaigns for active sponsors'
);

select throws_ok(
  $$select internal_notes from public.sponsor_campaigns$$,
  '42501',
  null,
  'anonymous readers cannot select campaign internal notes'
);

select lives_ok(
  $$insert into public.sponsor_impressions (campaign_id, sponsor_id, placement, page_context)
    values (
      'd1111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'property_listing',
      'property_results'
    )$$,
  'anonymous readers can record an eligible impression without a caller identity'
);

select throws_ok(
  $$insert into public.sponsor_impressions
    (campaign_id, sponsor_id, placement, page_context, occurred_at)
    values (
      'd1111111-1111-4111-8111-111111111111',
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      'property_listing',
      'property_results',
      now()
    )$$,
  '42501',
  null,
  'anonymous readers cannot provide the impression timestamp'
);

reset role;
set local role service_role;
select set_config('request.jwt.claim.role', 'service_role', true);
select is(
  (
    select count(*)::integer
    from public.sponsor_impressions
    where campaign_id = 'd1111111-1111-4111-8111-111111111111'
      and placement = 'property_listing'
      and page_context = 'property_results'
      and occurred_at <= now()
  ),
  1,
  'stored impression has the database timestamp and coarse context'
);

reset role;
set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);
select throws_ok(
  $$select * from public.sponsor_impressions$$,
  '42501',
  null,
  'anonymous readers cannot query impression history'
);

reset role;
rollback;
