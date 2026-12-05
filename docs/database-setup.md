# Lab 5 database and server setup

## Status and scope

A previous local verification recorded that `supabase db reset` applied the
numbered migrations and fictional seed, `supabase test db` passed 22 property /
sponsor and 24 services / bookings assertions, and `GET /api/properties`
returned HTTP 200 with one approved synthetic listing. In the current
verification pass, the local database was not running, so the expanded property
RLS suite could not be rerun. Its assertion plan is now 26; do not treat the
previous 22-assertion result as verification of the additions.

The optional `supabase_vector` container was restarting during the final status check. The database, REST API, and tested property workflow were available; vector functionality is not used by this lab's schema or routes.

## Separate services/bookings exercise

The exam services subsystem is separate from the Properties/Sponsors Labs 3–5 model above. Its migrations are `20261029140000_exam_services_persistence.sql` and `20261107150000_exam_services_duration_and_privacy.sql`; together they create `service_profiles`, `services`, and `service_bookings` with independent role and RLS policies. `src/app/api/services/route.ts` uses the session-scoped server client, so normal reads and provider inserts remain subject to RLS. See [the services authorization audit](./security-audit.md) and [services requirements](./requirements.md) for role-by-role test evidence and schema boundaries.

Run the seed only against a disposable local Supabase development database. It creates fictional `auth.users` identities, including a test administrator, with no usable password. Do not apply `supabase/seed.sql` to a hosted project.

## Clean local rebuild

1. Install Docker Desktop and the Supabase CLI using their official instructions. For this per-user Docker Desktop installation, add its CLI to the current PowerShell session:

   ```powershell
   $env:PATH = "$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin;$env:PATH"
   ```

2. From the repository root, start the local stack:

   ```powershell
   npx.cmd --yes supabase start
   ```

3. Reset the disposable database. This applies the numbered migration and local seed:

   ```powershell
   npx.cmd --yes supabase db reset
   ```

4. Run the row-level-security tests:

   ```powershell
   npx.cmd --yes supabase test db
   ```

5. Copy `.env.example` to `.env.local`. Obtain the local API URL, anon key, and service-role key from `npx.cmd --yes supabase status`; that command prints local credentials, so copy them directly into the ignored local file and never share its full output in logs, issues, or chat.
6. Start the application:

   ```powershell
   npm.cmd run dev
   ```

7. Verify that `GET /api/properties` returns only approved synthetic listings and that the home page shows loading, empty, and safe error states as appropriate.

To rebuild from a clean database, repeat `supabase db reset`. The migration is the source of schema truth; do not make manual schema changes in a hosted project.

## Environment and secret hygiene

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are the public Supabase endpoint and anon key; they are used by the server-side user-scoped client.
- `SUPABASE_SERVICE_ROLE_KEY` is a server-only secret used only by trusted admin route handlers. It must not be renamed with a `NEXT_PUBLIC_` prefix.
- `.env.example` contains placeholders only. `.env*` is ignored, with the example explicitly allow-listed.
- The browser calls the same-origin application API. The service-role key is not imported by any client component.

## Authorization matrix

| Actor | Public approved properties / active sponsors | Own unapproved content | Another owner's unapproved content | Approve or change owner / role |
|---|---|---|---|---|
| Anonymous | Read only | Denied | Denied | Denied |
| Authenticated owner | Read public content | Read/update own content; edits to approved property/sponsor create a private revision and return it to review | Denied | Denied by RLS and column grants |
| Different authenticated user | Read public content | Own records only | Denied | Denied |
| Administrator | Read through trusted admin API after server-side profile-role check | Trusted review routes may approve/return | Trusted review routes may approve/return | Only server-verified admin route with service-role key; never client-controlled role metadata |

`supabase/tests/rls.test.sql` exercises anonymous read/write rules, owner read/update, cross-owner denial, immutable ownership and role, inquiry privacy, admin visibility, approved property/sponsor revision capture, and a trusted service-role approval operation. The service-role cases alone are not proof of RLS; run the full suite with the anonymous/authenticated roles in the local database before claiming verification.

## Data flow

`request JSON → strict Zod validation → same-origin Next.js Route Handler → verified user session → Supabase RPC or query using the user-scoped client and RLS → database constraints/review state → explicit public-column query → strict output validation → UI`.

Admin approvals follow a separate path: verified user JWT → server-side `profiles.role` lookup → server-only service-role client → constrained status update. The service-role client is never used for ordinary owner operations.

## Design and operational notes

- Public reads filter approved properties and active sponsors, and the query names public columns explicitly.
- Ownership is derived from `auth.uid()`/verified user ID, not request payloads. Normal update grants do not include owner, status, or profile role.
- A security-definer RPC creates the property plus pending sponsor links atomically. It rejects unauthenticated calls, unexpected payload keys, and links to inactive sponsors; table checks and RLS continue to protect ordinary access.
- Editing approved property or active sponsor content captures the previously approved row in a private revision table and returns the changed record to review.
- Inquiries require authentication; table-level RLS prevents anonymous reads. Only the author, associated property owner, or admin can read the message/contact fields.
- The migration includes `properties`, `sponsors`, `property_sponsors`, `profiles`, `inquiries`, and private revision tables. The seed contains fictional records only.

## Entity relationship diagram

```mermaid
erDiagram
  AUTH_USERS ||--o| PROFILES : "has profile"
  AUTH_USERS ||--o{ PROPERTIES : owns
  AUTH_USERS ||--o{ SPONSORS : owns
  AUTH_USERS ||--o{ INQUIRIES : submits
  PROPERTIES ||--o{ PROPERTY_SPONSORS : links
  SPONSORS ||--o{ PROPERTY_SPONSORS : linked_to
  PROPERTIES ||--o{ INQUIRIES : receives
  PROPERTIES ||--o{ PROPERTY_REVISIONS : snapshots
  SPONSORS ||--o{ SPONSOR_REVISIONS : snapshots

  PROFILES {
    uuid id PK
    text display_name
    text role
  }
  PROPERTIES {
    uuid id PK
    uuid owner_id FK
    text status
    text street_address
  }
  SPONSORS {
    uuid id PK
    uuid owner_id FK
    text status
    text name
  }
  PROPERTY_SPONSORS {
    uuid property_id PK
    uuid sponsor_id PK
    uuid created_by FK
    text status
  }
  INQUIRIES {
    uuid id PK
    uuid property_id FK
    uuid user_id FK
    text email
    text message
  }
  PROPERTY_REVISIONS {
    bigint id PK
    uuid property_id FK
    jsonb approved_snapshot
  }
  SPONSOR_REVISIONS {
    bigint id PK
    uuid sponsor_id FK
    jsonb approved_snapshot
  }
```

`profiles.id` and the ownership/submission fields reference Supabase Auth users;
they are not independent user tables. Revision tables are private audit snapshots
for edits to already approved public content.

## Step 3: DDL proposal and manual inspection

The existing numbered migration was inspected locally against the Lab 5 schema
requirements. This is a manual review of the checked-in DDL, not evidence that
AI Studio generated or approved it. No AI Studio response has been supplied.

| Entity | Keys, nullability, and constraints inspected | Timestamps and delete behavior |
|---|---|---|
| `profiles` | `id` is the primary key and references `auth.users`; `role` is required, defaults to `member`, and is limited to `member` or `admin`; `display_name` is optional and length-bounded | `created_at` and `updated_at` are required `timestamptz`; deleting the Auth user cascades to the profile |
| `properties` | Generated UUID primary key; required `owner_id` defaults to `auth.uid()` and references Auth; required address, location, price, beds/baths, area, amenities, and status have checks; `address_line_2`, review note, reviewer, and review timestamps are nullable | Creation/update timestamps are required; deleting the owner cascades to properties; deleting the reviewer sets `reviewed_by` to null |
| `sponsors` | Generated UUID primary key; required owner, name, category, claims, and status; claims are bounded and non-null; URL is nullable and length-bounded | Required creation/update timestamps; deleting the owner cascades; deleting the reviewer sets `reviewed_by` to null |
| `property_sponsors` | Composite primary key `(property_id, sponsor_id)`; both references are required; `created_by` is required and defaults to `auth.uid()`; status is constrained | Required creation/update timestamps; deleting a linked property, sponsor, or creator cascades; deleting the reviewer sets `reviewed_by` to null |
| `inquiries` | Generated UUID primary key; property and user references, contact name, email, message, and status are required; contact fields are length-bounded | Required creation/update timestamps; deleting the referenced property or Auth user cascades to the inquiry |

The two revision tables use generated identity primary keys, required JSONB
snapshots, capture timestamps, and cascading foreign keys to their property or
sponsor. Indexes exist for owner lookups, public status/order queries, sponsor
links, and inquiry property/user timelines.

Manual-review questions to resolve before treating the DDL as final:

- The database bounds `amenities` values and array length, but does not prohibit
  duplicates; the property Zod contract does. Decide whether this invariant must
  also be enforced for direct database writes.
- The database bounds inquiry email length but does not check email syntax.
  Ensure the eventual inquiry write path validates it before insert.
- `website_url` is only length-bounded in SQL while the app contract requires a
  URL. Confirm whether database-level validation is also required.
- Auth-user deletion cascades remove owned listings, sponsors, and inquiries.
  Confirm this data-retention behavior is intended.

Use this prompt in AI Studio to obtain the required proposal. Do not provide
credentials, real user records, or private contact data:

```text
Act as a defensive PostgreSQL database engineer. Propose PostgreSQL DDL for a
Supabase neighborhood-listing app with these entities: profiles (one-to-one
with auth.users, display name and member/admin role); properties (owner,
address, city/state/ZIP, price and basis, bedrooms, bathrooms, square feet,
amenities, draft/pending/approved/rejected review state); sponsors (owner,
name, category, optional website URL, claims, draft/pending/active/rejected
review state); property_sponsors (many-to-many link with its own pending/
approved/rejected review state); and inquiries (property, authenticated
submitter, contact name, email, message, new/reviewed/closed state).

Include primary and foreign keys, explicit nullability, checks, timestamptz
columns, indexes, and an explicit ON DELETE action for every foreign key.
Assume Supabase Auth owns user identities. Do not create credentials or real
sample personal data. Return the proposed DDL, assumptions, and executable
positive and negative tests for ownership, public approved/active reads,
inquiry privacy, and unauthorized status/owner changes. Flag any design choice
that needs human confirmation instead of silently choosing it.
```

AI Studio execution, its original unedited response, and the student's accept /
reject decisions remain pending. Compare its proposal to the migration above
and preserve any differences and verification; do not label this prompt as an
AI Studio result.

## Lab 5 completion status

| Checklist area | Current implementation/evidence | Still needed |
|---|---|---|
| Environment template and ignore rules | Placeholder-only `.env.example`; `.env.local` and Supabase local state are ignored in this branch | Each contributor must verify their own local environment before use |
| Schema, numbered migration, fictional seed | Migration and local seed are checked in | Preserve a clean reset/test result with the submitted evidence |
| RLS and SQL role tests | Policies cover public reads, owners, inquiry privacy, and admin paths; `supabase/tests/rls.test.sql` now includes added denial cases | Re-run the local database tests and record the actual updated assertion count |
| Server clients and routes | Server-only clients, property GET/POST, sponsor GET, and trusted admin review PATCH routes exist | Owner-facing sponsor writes and inquiry submission do not yet have application API routes |
| UI | Property and sponsor sections load through same-origin routes and show loading, empty, and error states | Add inquiry UI only if required by the assignment; verify the relevant create flow end to end |
| AI collaboration | Manual migration inspection and an AI Studio prompt are now recorded above | Run AI Studio, preserve its actual DDL response, document accept/reject decisions, and obtain actual ChatGPT/Gemini critiques with verification |
| Secret/history scan | A Lab 5-only pattern scan of 69 worktree files and 283 reachable branch objects found no matches; `.env.local` is ignored | Pattern scans are bounded evidence, not proof that all possible secrets are absent |
| Self-review and publication | Local migration/RLS documentation is present | Eric's documented self-review, disposition of findings, and final PR/submission links remain outstanding |
| Current app verification | 17 tests, lint, typecheck, fixture validation, and production build pass with Next.js 16.4.6; `npm audit --omit=dev` reports zero production findings | RLS suite needs a running local Supabase database; full audit still reports 1 critical and 7 moderate development-dependency findings |

## Remaining checks

- Configure disposable local auth sessions and verify property POST and admin routes end-to-end under the intended identities; do not treat the local seed admin as production authorization.
- Decide whether the Lab 5 acceptance criteria require owner-facing sponsor creation and inquiry submission endpoints; implement and test them if required.
- Run the updated property/sponsor and services RLS suites after resetting only the disposable local database.
- Complete Eric's self-review, address or explicitly disposition findings, and retain the actual PR and submission links.

## Lab 5: `properties` RLS policy and role evidence

The target table is `public.properties`, declared in
`supabase/migrations/20261102000100_create_listing_platform.sql`. This is the
Lab 5 neighborhood-listing schema; the separate exam Services/Bookings schema
does not replace it.

The migration declares the following RLS setting and policies for this table:

```sql
alter table public.properties enable row level security;

create policy "Public can read approved properties"
  on public.properties for select to anon, authenticated
  using (status = 'approved');

create policy "Owners and admins can read their property records"
  on public.properties for select to authenticated
  using ((select public.owns_property(id)) or (select public.is_platform_admin()));

create policy "Owners can create their own draft property"
  on public.properties for insert to authenticated
  with check (owner_id = (select auth.uid()) and status in ('draft', 'pending'));

create policy "Owners can update their own property content"
  on public.properties for update to authenticated
  using ((select public.owns_property(id)) or (select public.is_platform_admin()))
  with check (
    ((select public.owns_property(id)) and status <> 'approved')
    or (select public.is_platform_admin())
  );

create policy "Owners can delete unapproved properties"
  on public.properties for delete to authenticated
  using (
    ((select public.owns_property(id)) and status <> 'approved')
    or (select public.is_platform_admin())
  );
```

`owns_property(id)` checks that the row's `owner_id` equals `auth.uid()`.
`is_platform_admin()` checks the authenticated user's protected `profiles.role`
for `admin`; it is not a client-supplied JWT metadata claim. Policies are
combined permissively, but column grants also constrain operations: the
migration does not grant `anon` any table access for writes, and authenticated
users' `properties` UPDATE grant excludes `owner_id`, `status`, and review
columns. Thus even a profile-admin session cannot directly update `status`
through the ordinary table grant. The trusted admin route performs moderation
after its server-side role check using `service_role`, which bypasses RLS; that
credential must never be exposed to a client.

| Principal | One permitted operation | One denied operation and enforced condition |
|---|---|---|
| Anonymous (`anon`) | `SELECT` approved rows; `status = 'approved'` | `INSERT` a property; no `anon` INSERT grant or INSERT policy |
| Resource owner (authenticated) | `UPDATE` own unapproved property's editable content; `owns_property(id)` and `status <> 'approved'` | Change `owner_id` or `status`; those columns are absent from the authenticated UPDATE grant, and the update check also requires ownership and a non-approved resulting status |
| Other authenticated user | `SELECT` approved public rows; `status = 'approved'` | `SELECT` another owner's pending/draft row; neither the public predicate nor `owns_property(id)` / `is_platform_admin()` matches |
| Administrator (authenticated profile with `role = 'admin'`) | `SELECT` any property; `is_platform_admin()` | Directly `UPDATE status`; the authenticated column grant excludes `status`. Moderation is reserved for the server-verified `service_role` path |

### Diagnostic test payloads and observed database results

These are SQL-level tests against the migration, not captured PostgREST HTTP
transcripts. In the pgTAP test, anonymous execution sets `ROLE anon` and the
JWT role claim to `anon`; it has no user access token. The blocked insert
payload and role setup are:

```sql
begin;
set local role anon;
select set_config('request.jwt.claim.role', 'anon', true);

insert into public.properties
  (street_address, city, state, zip_code, price, price_basis, bedrooms, bathrooms, square_feet)
values
  ('1 Test Road', 'Sampleton', 'CA', '90001', 100, 'purchase', 1, 1, 500);
```

The test uses `throws_ok(..., '42501', ...)`, so the asserted database result
is SQLSTATE **`42501`** (insufficient privilege); it does not assert or capture
the server's error-message text. This denial is also supported by the migration's
explicit privilege revoke and absence of an `anon` INSERT grant.

For the other authenticated user, the test sets `ROLE authenticated` and
`request.jwt.claim.sub` to
`20000000-0000-4000-8000-000000000002`, a non-owner, then submits the following
query after this role/JWT setup:

```sql
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000002', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"20000000-0000-4000-8000-000000000002","role":"authenticated"}',
  true
);

select count(id)::integer
from public.properties
where id = '22222222-2222-4222-8222-222222222222';
```

The asserted database result is **`0`** for the owner's pending property
`22222222-2222-4222-8222-222222222222`. RLS filters the row rather than raising
an error. A corresponding PostgREST read (with the project's anon key in
`apikey` and the other user's session JWT in `Authorization: Bearer ...`) is
expected to return HTTP 200 with `[]`; that HTTP response was not captured by
the SQL test and is not claimed here as a live API result.

Reproduce the two database cases with `npx.cmd --yes supabase test db` after
starting the disposable local Supabase stack and applying its seed. The test
source is `supabase/tests/rls.test.sql`. The repository records an earlier
passing 22-assertion property/sponsor run, which covered these baseline
anonymous-write and cross-owner-read cases. The file now plans 26 assertions;
the expanded suite has not been rerun in the current verification pass.

An empty `[]` for an unauthorized `SELECT` is the normal RLS row-filtering
behavior: it does not reveal whether the hidden record exists, and the caller
cannot distinguish a hidden record from no matching record. An explicit
`403`/SQLSTATE `42501` indicates the requested operation itself was rejected
(for example, a write with insufficient privilege); it reveals that the
operation is disallowed. Do not treat an empty result from a write as proof of
success or assume every unauthorized read should return `403`.
