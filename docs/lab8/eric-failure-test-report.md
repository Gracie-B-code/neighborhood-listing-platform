# Eric Juarez - Lab 8 failure and happy-path test report

Student: Eric Juarez

This is Eric's assigned work. It must be executed and signed from Eric's own
GitHub account or replaced by a transparently attributed test log. No status
below is claimed until Eric supplies actual observations and evidence.

## Test environment

- Final tested commit:
- Branch/PR:
- Environment: production / local production mode / hosted development
- Base URL:
- Browser and version:
- Database/fixture state:
- Date/time and timezone:
- Person executing the test:

## Required scenario matrix

| Case | Setup | Action | Required observable result | Evidence | Status |
| --- | --- | --- | --- | --- | --- |
| Happy path | Use one approved, realistic fixture with an existing database connection | Apply a valid city and rent filter, open the matching property, and complete one normal journey | Real matching result; no error state; no crash; data shown consistently | Screenshot/log/link | Pending |
| No results | Seed or select a valid filter combination with no matches | Submit filter | Clear empty state; no raw error or misleading item count | Screenshot/log/link | Pending |
| Bad filter | Submit a malformed or out-of-contract filter | Submit filter | Invalid input is handled without database work or an unhandled exception | Screenshot/log/link | Pending |
| Database error | Use a controlled unavailable/denied database response or stop the configured development service | Submit a read or normal action | Graceful unavailable state and safe error body; no secrets or stack trace | Screenshot/log/link | Pending |
| Expired sponsor | Use an expired fictional sponsor fixture or controlled sponsor response | Load/list a listing associated with expired sponsor data | Expired sponsor is excluded or clearly inactive; expired copy/callback is not presented as active | Screenshot/log/link | Pending |
| Broken image | Use a missing fictional image path or remove a test image | Load affected property | Graceful image fallback; no broken-layout or uncaught asset error | Screenshot/log/link | Pending |
| Additional failure, if needed | Name one extra relevant edge case | Execute it | Safe, understandable result | Screenshot/log/link | Pending |

## Exact reproducible steps

Add commands, fixture IDs, request bodies or UI selectors for every row above.
Do not commit credentials, personal data, or real booking contact information.

## Findings

| Finding ID | Scenario | Severity | Steps/repro | Actual vs. expected | Proposed fix | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Pending |  |  |  |  |  |  |
