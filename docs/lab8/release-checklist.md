# Lab 8 release checklist

No item marked `Pending` may be described as complete.

| Item | Required evidence | Status | Owner |
| --- | --- | --- | --- |
| Incomplete nonessential items moved from release milestone | Milestone/board link and moved-item list | Pending | Grace/team |
| Exact demo path approved | [README demo path](README.md) | Prepared; approval pending | Team |
| Main pulled; branch drift resolved | Fetch/merge-base log or PR | Pending; no merge performed | Grace |
| Integration changes require PRs | Repository branch rules/PR history | Pending | Grace |
| Build | New CI build log | Pending | Grace |
| Lint | New CI lint log | Pending | Grace |
| Unit/API tests | New CI test log | Pending | Grace |
| Migration applies to clean database | Timestamped clean-database run and migration log | Pending | Team |
| RLS matrix verified | Hosted or PGlite evidence at the final commit | Existing evidence; rerun at release commit pending | Team |
| Automated accessibility | Current run on final build | Existing browser evidence; rerun pending | Team |
| Responsive layout | Final screenshot/test record at 390, 820 and 1280 px | Existing evidence; rerun pending | Team |
| Links and routes | Final route/link crawl and 404 check | Pending | Team |
| Fictional property/sponsor data | Approved fixture source and loaded-data evidence | Pending | Team |
| Production mode local run | Local production URL/build log | Pending | Team |
| Failure test matrix | [Eric's report](eric-failure-test-report.md) | Pending Eric | Eric |
| Usability test | Instructor-approved five-person or approved substitute; three tasks; no coaching | Pending | Team |
| Severity findings and blocker fixes | [Vanessa's risk report](vanessa-release-risk-review.md) | Pending Vanessa | Vanessa |
| Host environment variables | Host screenshot/redacted configuration record | Pending | Grace |
| Callback URLs | Registered URL and callback verification | Pending | Grace |
| GitHub release v0.5.0 | Release notes, setup, known limits, rollback | Pending | Grace |
| Five-minute demo rehearsal | [Demo script](demo-script.md) with recorded outcome | Pending | Team |
| Individual reflections | Personal commit/PR and rejected AI suggestion with technical reason | Pending | Team |

## Blocker policy

A release blocker is work that prevents the app from opening safely, accurately,
persisting or serving expected data, or demonstrating its required behavior.
A documentation-only gap is not automatically a blocker. It becomes a blocker
when it creates an unsupported release claim, missing authorization, or no
reproducible evidence for a required feature.
