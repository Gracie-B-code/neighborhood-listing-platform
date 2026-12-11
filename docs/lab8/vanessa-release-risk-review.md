# Vanessa Palomera - missing evidence, assumptions, and release blockers

Student: Vanessa Palomera

This is Vanessa's assigned review. It must identify items using the completed
checklist and Eric's test report. Existing evidence in this repository may be
referenced, but each source's original scope must be retained. A checklist entry
is not evidence unless a dated result or reproducible report is attached.

## Missing evidence

| ID | Missing evidence | Why it matters | Priority | Owner | Latest needed |
| --- | --- | --- | --- | --- | --- |
| M-01 | Lab 8 commit and PR diff evidence | Distinguishes this package from historical midterm/Lab 3/Lab 4 work | High | Grace | Before review |
| M-02 | Fresh CI run on Lab 8 PR | Current historical lint/build/test evidence is not a new PR gate | High | Grace | Before merge request |
| M-03 | Clean-database migration applied and captured | Hosted and PGlite runs do not prove a zero-to-release migration at the final commit | High | Team | Before release |
| M-04 | Eric's six-scenario execution report | Required happy/no-results/bad-filter/database-error/expired-sponsor/broken-image evidence is absent | High | Eric | Before release |
| M-05 | Usability study with five participants or approved substitute | Existing automated browser checks do not test discoverability or uncoached user behavior | High | Team | Before claim |
| M-06 | Current production build and callback/environment verification | Historical production URL evidence may not match the final Lab 8 commit | High | Grace | Before release |
| M-07 | v0.5.0 release notes and rollback evidence | The repository is not yet confirmed at a v0.5.0 release state | Medium | Grace | Before release |
| M-08 | Team-attributed individual reflections and personal commits | Personal contribution and rejected-AI-reason evidence is incomplete | High | Eric/Vanessa/Grace | Before submission |

## High-risk assumptions

| ID | Assumption to challenge | Risk | Evidence needed |
| --- | --- | --- | --- |
| A-01 | Historical tests represent the final branch | The shared/main branch and Lab 8 branch have drift | Re-run CI and smoke tests at the release SHA |
| A-02 | Existing RLS and API evidence is a complete release security check | It predates branch changes and has manual/host scope boundaries | Re-run applicable matrix at final commit |
| A-03 | Expired-sponsor behavior exists | The visible code appears to use a static sponsor banner; no expiry field or rule is evident in the existing interface | Confirm schema/UI behavior or explicitly mark it out of scope |
| A-04 | Broken-image handling exists | Static assets can fail; fallback behavior is not established by the existing evidence | Test and implement fallback if needed |
| A-05 | A successful hosted URL proves callback/environment correctness | A public homepage and API may coexist with broken auth or callback configuration | Redacted host settings and callback smoke test |
| A-06 | Automated accessibility checks prove usability | Automated checks do not replace uncoached human test tasks | Run/record the required usability test |
| A-07 | Production deployment equals release approval | Deployment can be technically healthy while evidence, demo, rollback or submitter gates remain incomplete | Apply the smallest blocker list below |

## Smallest set of release blockers

This is the preliminary review. Vanessa must confirm or revise it after Eric's
report and the final evidence run.

1. **Safe/accurate happy and failure behavior:** Eric's required six scenarios
   pass or have a documented, accepted scope decision.
2. **Secure final commit:** CI, lint, tests and build pass on the exact release
   PR/commit; the applicable RLS and migration evidence is current.
3. **Production configuration:** deployment URL, environment variables and
   callback URLs are verified without exposing secrets.
4. **Attributable submission evidence:** all three students' personal commits
   or review contributions, reflections and remaining account links are present.
5. **Human-usable core journey:** the approved usability tasks complete without
   coaching; critical/high findings are fixed or explicitly accepted by the team
   and instructor.

Not automatically blockers, but requiring an explicit decision:

- Expired sponsor behavior if the schema does not support expiry.
- Coverage-zone/district omissions already documented in the requirements.
- Moderate development-only dependency advisories.
- Known evidence limitations that are accurately labeled rather than hidden.

## Final decision

- Release recommendation:
- Blocker IDs:
- Accepted known limitations:
- Reviewer name and GitHub account:
- Review commit/date:
