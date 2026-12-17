# Lab 8 - Midterm Integration, Deployment, and Demonstration

Status: prepared integration package; implementation and human verification remain
pending. This branch is for Lab 8 review only. It has not been merged into main,
and no pull request from this branch will be merged as part of this preparation.

Branch: `lab-8-midterm-integration-deployment-and-demonstration`

## Team assignments

| Student | Required responsibility | Deliverable |
| --- | --- | --- |
| Eric Juarez | Test one happy path and at least five failures: no results, bad filter, database error, expired sponsor, and broken image | Complete [Eric's test report](eric-failure-test-report.md) with observed status, evidence and reproduction steps |
| Vanessa Palomera | Given this checklist and test report, identify missing evidence, high-risk assumptions, and the smallest set of release blockers | Complete [Vanessa's release-risk review](vanessa-release-risk-review.md) |
| Grace (course team member) | Coordinate the release package, demo rehearsal, deployment/release evidence, and personal AI/reflection records | Complete [the release checklist](release-checklist.md), [demo script](demo-script.md), and individual reflection template |

The assignment must be attributed only to work actually performed from each
student's account. The assignment does not establish that Eric or Vanessa has
completed or approved the assigned work merely because their names appear here.

## Exact demo path

1. Open the production or production-mode local homepage.
2. Show the fictional property listing and filter for `Maplehaven`.
3. Apply a realistic maximum rent and confirm the matching property.
4. Use the happy-path service or booking journey available in the deployed build.
5. Demonstrate one or more graceful failure states without exposing credentials.
6. Show the release evidence page or concise test summary.
7. Explain the architecture, migration/RLS boundary, known limitations and next step.

Do not begin with the development server and do not claim a failed or fictional
failure as real production evidence. Record the exact route and commit used.

## Branch and integration state

- `origin/main` was fetched during preparation.
- The Lab 8 branch is a separate course-history branch and has not been merged.
- Branch drift must be resolved through an instructor-approved PR review later;
  this package does not merge or fast-forward it.
- PR-only integration changes are required. Direct pushes to `main` are not
  acceptable for the remaining feature or release work.

## Release package

- [Release checklist](release-checklist.md)
- [Eric failure-test report template](eric-failure-test-report.md)
- [Vanessa release-risk review template](vanessa-release-risk-review.md)
- [Five-minute demo rehearsal](demo-script.md)
- [Individual reflection template](individual-reflections.md)
- [Production release gate map](production-release-gates.md)
- [GitHub Actions CI workflow](../../.github/workflows/ci.yml)

Existing historical evidence in `docs/evidence/midterm/` and
`docs/testing-midterm.md` may be reused only with its recorded scope and
limitations. It is not enough to claim a newly observed Lab 8 result.
