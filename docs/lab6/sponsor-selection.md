# Lab 6: Contextual sponsor selection

## Eligibility policy

The only ad placement in this lab is `property_listing`, adjacent to an
approved property card. A candidate is eligible only when all of these are
true:

1. The sponsor has `status = 'active'` (reviewed and approved).
2. The campaign has `approval_status = 'approved'` and `is_active = true`.
3. The campaign placement is `property_listing`.
4. Its window is start-inclusive and end-exclusive:
   `starts_at <= now < ends_at`.
5. The property's five-digit ZIP is the campaign's `primary_zip_code` or is
   explicitly present in its curated `coverage_zip_codes`.

ZIP+4 property codes are normalized to their first five digits. The application
does not calculate distance from ZIP numbers or infer a radius. A coverage ZIP
must be supplied from a program-approved service-area list; no authoritative
ZIP geography source is currently bundled with the project. This can create
coarse boundaries and must not be interpreted as a demographic or housing
eligibility rule.

The public query selects only campaign delivery fields and the sponsor's
public name, category, website, and claims. `internal_notes` is omitted from
the query and from `anon`/`authenticated` column grants. No caller identity,
property price, bedroom count, or inferred trait participates in selection.

## Selection and presentation

`selectSponsor(context, candidates)` is a pure function. It rejects inactive,
unapproved, wrong-placement, out-of-window, and out-of-coverage candidates.
An exact primary-ZIP match outranks a curated coverage-ZIP match. Within the
same location rank, greater priority wins. Remaining ties are sorted by
campaign ID and rotated using a stable hash of placement plus a
property-ID/UTC-date key. This avoids dependence on database row order,
`Math.random()`, user identity, or request timing while allowing predictable
daily rotation.

The property-results UI shows the selected card with its adjacent **Sponsored**
label. If selection produces no candidate, it displays a platform
“Neighborhood message”; if the candidate API fails, it displays an explicit
unavailable message instead of claiming there was no eligible sponsor.

The click endpoint accepts a sponsor ID, looks up the current active sponsor's
stored `website_url`, and redirects only to a valid HTTPS URL without embedded
credentials. The client cannot submit a destination URL.

## Impression privacy

When a selected placement enters the viewport, the client submits only the
campaign ID, sponsor ID, placement, and coarse `property_results` page context.
PostgreSQL supplies the timestamp. The schema stores no IP address, user ID,
full property address, or property ZIP. Public clients can insert an eligible
impression but cannot read impression history or set the timestamp.

## Predictable demo outcomes

Using the fixed demo clock `2026-12-04T20:00:00Z`:

| Property | Context ZIP | Expected placement |
|---|---:|---|
| 100 Example Lane | `90001` | Fictional Oak Market (exact primary ZIP) |
| 400 Model Avenue | `97036` | Imaginary Garden Co-op (configured coverage ZIP; campaign primary is `97034`) |
| 55 Mockingbird Way | `98001` | Neighborhood message (no active eligible campaign) |

These are fictional listing and sponsor fixtures. The nearby result is based on
an explicit synthetic campaign coverage list, not a ZIP-distance calculation
or a claim about verified physical proximity. Production coverage ZIPs require
an approved service-area source.

## Tests and performance check

Run the application tests with `npm.cmd test`; the sponsor selector tests cover
exact and nearby ZIPs, inactive and unapproved sponsors, wrong placement,
start/end boundaries, expired and future campaigns, ties, ZIP+4 normalization,
no match, malformed context, and strict rejection of extra candidate fields.
Destination tests reject unsafe URL schemes and credentials. The Supabase
pgTAP file `supabase/tests/sponsor_campaigns.test.sql` covers public campaign
visibility, private notes, impression insertion, coarse context, and private
impression history.

The candidate query filters on placement, approval, active state, date window,
and ZIP-array overlap. No additional index was added without measured
justification. Run this plan against the disposable local database after it is
available:

```sql
explain (analyze, buffers, format text)
select campaign.id, campaign.sponsor_id, campaign.priority
from public.sponsor_campaigns as campaign
join public.sponsors as sponsor on sponsor.id = campaign.sponsor_id
where campaign.placement = 'property_listing'
  and campaign.approval_status = 'approved'
  and campaign.is_active
  and campaign.starts_at <= now()
  and campaign.ends_at > now()
  and sponsor.status = 'active'
  and campaign.coverage_zip_codes && array['90001', '97036']::text[];
```

The local Supabase database was unavailable during this implementation pass,
so no live query plan or pgTAP result is claimed. If a local plan shows a
material scan cost at the expected campaign volume, evaluate a GIN index on
`coverage_zip_codes` and a B-tree index for the campaign status/date filters,
then rerun the plan before adding either.

## Verification completed

- `npm.cmd test`: 32 tests passed.
- `npm.cmd run lint`, `npm.cmd run typecheck`, and `npm.cmd run build`: passed.
- With `DEMO_MODE=true`, the production server returned HTTP 200 for the
  homepage and property API; the placement API returned the two expected
  campaign IDs and did not include `internal_notes`.
- The demo impression endpoint returned HTTP 204, the sponsor redirect returned
  HTTP 302 to the stored HTTPS demo URL, and an invalid ZIP request returned
  HTTP 400.
- Browser inspection showed the exact-match sponsor, configured-coverage
  sponsor, and house-message fallback adjacent to the three demo properties,
  with **Sponsored** disclosure on each sponsor card.
- Docker was unavailable, so the Supabase pgTAP suite and the EXPLAIN plan
  remain pending local-database verification.

## Adversarial review record

Prompt used for the local review:

> Act as an adversarial tester for a contextual sponsor-selection function.
> Use only this abstract contract: an active sponsor and an approved, active
> campaign must match the placement; eligibility dates are start-inclusive and
> end-exclusive; a property's five-digit ZIP must match the campaign's primary
> ZIP or an explicitly configured coverage ZIP; exact matches rank ahead of
> coverage matches; priority ranks next; ties use a stable property-ID/UTC-date
> rotation key. Generate boundary cases for dates, ZIP/ZIP+4, empty candidate
> sets, inactive and unapproved records, ties independent of input order, no
> match, and unsafe redirect destinations. For each, provide an input summary,
> expected result, and reason. Do not propose profiling, sensitive-trait
> inference, caller identity, or housing eligibility decisions.

An independent local Copilot code-review agent reviewed the implementation
diff for query exposure, eligibility, event privacy, and redirects. It reported
no significant issues; there were no additional findings to accept or reject.
The selector tests cover the adversarial cases listed in the prompt.

ChatGPT and Gemini were not queried from this session: project code was not sent
to third-party systems. The partner can use the abstract prompt above without
sharing repository code, secrets, or private data, then record their actual
outputs and which findings became verified tests. No external output is
represented as received.

## Partner handoff

- Run the three demo outcomes and add a short evidence note with observed
  results.
- Review the sponsor disclosure and fallback copy for clarity/accessibility.
- If using ChatGPT or Gemini, use only the abstract prompt above; record actual
  outputs, rejected suggestions, and tests used to verify accepted findings.
- Start the disposable Supabase stack, run `npx.cmd --yes supabase test db`,
  execute the documented EXPLAIN plan, and record results before claiming
  database/performance verification.
- Add the evidence/review contribution in the partner's own attributable
  commit, then open the PR against `main`.

## Commit record

Implementation and this policy/test record are intended for the Lab 6 feature
branch. The commit hash will be recorded after the changes are committed.
