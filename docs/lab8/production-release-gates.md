# Lab 8 - Production release gates

This document maps the eight production-release gates to the commands and
evidence available in this repository. "Implemented" means the repository has
an executable check; "partial" means evidence exists but the check is not yet
a complete CI/CD release gate; "missing" means there is no repository
implementation.

The authoritative CI entry point is
[`.github/workflows/ci.yml`](../../.github/workflows/ci.yml). It currently
runs checkout, dependency installation, lint, tests, and build on pull requests
and pushes to `main`. It does not currently run migration, hosted RLS,
production UI/a11y, deployment smoke, or rollback gates.

## 1. Production build

**Automated trigger / command**

GitHub Actions step:

```yaml
- name: Build
  run: npm run build
```

Local/npm command:

```bash
npm run build
```

The script is `next build` in `package.json`.

**Pass criteria (exit code 0)**

The build process exits 0, Next.js compiles successfully, TypeScript completes,
and static page generation completes. A repository-observed pass includes:

```text
✓ Compiled successfully
✓ Finished TypeScript
✓ Generating static pages
```

**Blocking failure evidence**

The gate is blocking when the build step exits nonzero. Representative output:

```text
Failed to compile.
Type error: ...
```

or:

```text
Error: TypeScript exited with code 1
```

GitHub Actions marks the Build step failed and subsequent deployment should
not proceed.

**Status:** Implemented in CI.

## 2. Automated test suite

**Automated trigger / command**

GitHub Actions step:

```yaml
- name: Test
  run: npm test
```

Local/npm command:

```bash
npm test
```

The package script runs Node's test runner over `tests/*.test.ts`.

**Pass criteria (exit code 0)**

The test process exits 0 and all assertions pass. A repository-observed pass
for this checkout was:

```text
ℹ tests 42
ℹ pass 42
ℹ fail 0
```

**Blocking failure evidence**

Representative output:

```text
✖ migration rebuild and PostgreSQL RLS positive/negative authorization matrix
AssertionError [ERR_ASSERTION]
ℹ fail 1
npm ERR! code 1
```

The Test step must be treated as failed and block the build/deployment pipeline.

**Status:** Implemented in CI.

## 3. Data migration integrity

**Automated trigger / command**

No dedicated migration/clean-database npm script or CI step currently exists.
The migration is exercised indirectly by:

```bash
npm test
```

or a focused run:

```bash
node --conditions=react-server --import tsx --test tests/security.test.ts
```

The PGlite test rebuilds
`supabase/migrations/20261029140000_exam_services_persistence.sql`.

For a complete clean-database gate, the intended Supabase CLI approach should
be added and reviewed against the target project/environment before use:

```bash
supabase db reset
```

That command is proposed documentation, not a repository script or CI step in
the current checkout.

**Pass criteria (exit code 0)**

The migration applies to a clean database and the PGlite rebuild/test matrix
finishes successfully with exit code 0. Required objects, constraints,
forward-compatibility, and rerun behavior must match the migration procedure
approved for the environment.

**Blocking failure evidence**

Representative PostgreSQL/Supabase output:

```text
ERROR: relation "profiles" already exists
```

```text
ERROR: syntax error at or near ...
```

or:

```text
AssertionError [ERR_ASSERTION]
```

Any nonzero migration command or failed migration rebuild should be blocking.

**Status:** Partial PGlite evidence; clean Supabase database/CI gate missing.

## 4. Row-level security (RLS) enforcement

**Automated trigger / command**

The RLS matrix is included in the normal test suite:

```bash
npm test
```

Focused test:

```bash
node --conditions=react-server --import tsx --test tests/security.test.ts
```

It rebuilds the migration in PGlite and verifies RLS flags and
positive/negative authorization behavior.

**Pass criteria (exit code 0)**

The RLS test file exits 0. All five required tables have RLS enabled and
policies; anonymous/provider/merchant/client/admin behavior matches the
matrix; unauthorized reads are zero rows or the test's permission denial;
and unauthorized writes are denied.

Repository-observed pass lines include:

```text
✔ all five tables have RLS enabled
✔ anonymous sees approved services, active categories and approved mappings only
✔ provider owns draft/suspended CRUD; other-provider, pending/live writes denied
✔ client can book but cannot read bookings or create services/escalate role
```

**Blocking failure evidence**

Representative failures:

```text
AssertionError [ERR_ASSERTION]: expected 0 not to be 1
```

```text
permission denied
```

```text
new row violates row-level security policy
```

An API authorization test should also block if PostgreSQL `42501` is not handled
as the expected safe denial rather than exposed or treated as success.

**Status:** Partial PGlite/API evidence; hosted RLS CI gate missing.

## 5. Accessibility (a11y) gate

**Automated trigger / command**

The repository includes Axe Playwright tests:

```bash
npm run test:ui:production
```

The script runs:

```text
playwright test --config=playwright.production.config.ts
```

A targeted proposed/local run is:

```bash
npx playwright test --config=playwright.production.config.ts tests/services.spec.ts
```

The existing Axe checks are in `tests/services.spec.ts`.

**Pass criteria (exit code 0)**

The production Playwright run exits 0 and the Axe assertions find no violations:

```typescript
expect(results.violations).toEqual([]);
```

The repository also checks the services layout at 390, 820, and 1280 px.
Current repository evidence does not implement the assignment's suggested
Lighthouse score $\ge 90$ as a machine gate.

**Blocking failure evidence**

Representative Playwright/Axe output:

```text
expected [] to deeply equal [ ...violations... ]
1 failed
```

Axe violations identify rule IDs, impact, and affected elements, for example:

```text
aria-* / color-contrast / image-alt
```

**Status:** Tests exist and may be runnable locally; Axe/Lighthouse is not in CI.

## 6. Usability / core flow

**Automated trigger / command**

All configured UI specs:

```bash
npm run test:ui:production
```

Integrated listing flow:

```bash
npx playwright test --config=playwright.production.config.ts tests/combined-page.spec.ts
```

Services/booking flow:

```bash
npx playwright test --config=playwright.production.config.ts tests/services.spec.ts
```

**Pass criteria (exit code 0)**

Playwright exits 0 and required locators, filters, navigation, request payload,
and confirmation assertions pass. The listing flow should find the expected
Maplehaven/Maple Court result, open details, and interact with the appointment
control. The booking test should submit the expected payload and show the
expected receipt.

**Blocking failure evidence**

Representative Playwright output:

```text
Error: locator.click: Timeout 30000ms exceeded.
Call log:
  - waiting for locator('...')
```

```text
Error: expect(locator).toBeVisible: element(s) not found
1 failed
```

**Status:** Playwright flows exist; not a production CI gate.

## 7. Deployment smoke test

**Automated trigger / command**

The repository has `scripts/verify-deployment.mjs`, run manually with:

```bash
node --env-file=.env.local scripts/verify-deployment.mjs
```

It is not currently an npm script or CI step.

**Pass criteria (exit code 0)**

The script exits 0 and no outcome has `result: "FAIL"`. The script checks the
hard-coded production URL, homepage and API responses, JS secret scanning,
fictional booking persistence, and anonymous privacy. The script's `/` check
requires HTTP 200 and `/api/services` HTTP 200.

There is no `/api/health` route in the current repository, so the assignment's
example `/api/health` check is not yet represented.

**Blocking failure evidence**

Representative script output:

```text
FAIL: Public production homepage returns 200 and contains the services section (CHECK_FAILED)
```

or:

```text
FAIL: Production services GET returns the approved fixture and exactly the public columns (CHECK_FAILED)
```

The script sets `process.exitCode = 1` when an outcome fails. A CI step wired
directly to this command would halt deployment on nonzero exit.

**Status:** Partial/manual smoke script; hard-coded URL, not npm/CI gate.

## 8. Automated rollback protocol

**Automated trigger / command**

No rollback script, hosting webhook, or GitHub Actions rollback job exists in
the repository. Smoke failure is not currently coupled to an executable rollback.

**Pass criteria (exit code 0)**

No repository pass criterion currently exists. A complete gate would need:

- a previous known-good deployment/commit target;
- the smoke-failure trigger;
- a platform-specific rollback command/API;
- post-rollback smoke verification;
- exit-code handling and audit evidence;
- confirmation that a database or configuration change is rollback-safe.

**Blocking failure evidence**

There is no implemented repository-specific rollback evidence. A truthful
blocking statement is:

```text
BLOCKED: automated rollback is not implemented; no previous deployment target,
rollback command, and post-rollback verification are present in the repository.
```

Do not claim a generic Vercel or Supabase command is implemented unless it is
added and verified for this project.

**Status:** Missing.

## Gate summary

| Gate | Current repository status |
| --- | --- |
| Production build | Implemented in CI |
| Automated tests | Implemented in CI |
| Migration integrity | Partial PGlite; no clean-database CI gate |
| RLS | Partial PGlite/API; no hosted CI gate |
| Accessibility | Tests exist; not in CI |
| Usability/core flow | Playwright tests exist; not in CI |
| Deployment smoke | Manual/hard-coded script; not an npm/CI gate |
| Automated rollback | Missing |

For a defensible Lab 8 release claim, a team should not mark gates with partial
or missing status as complete. Release owners should also retain the exact
commit SHA, URL/environment, command output, and timestamp for each observed
gate run.
