# Chaos & Resilience Drill Log

## Repository-supported implementation status

- The tutorial React client now has API error state, accessible `role="alert"`
  retry UI, a search filter, and property-card image fallback handling.
- The Express server now exposes a protected `/api/admin/trigger-sync` route.
- A BullMQ `mls-sync-queue` worker is configured with 3 attempts and
  exponential backoff (2 seconds initial delay).
- Production Compose passes Redis and `RESO_API_BASE_URL` configuration to the
  API.

## Not executed as real evidence

The following require a live production stack, browser/assistive-technology
session, or authorized team environment and cannot honestly be represented as
completed from repository inspection alone:

- PostgreSQL stop/start self-healing drill
- Broken MLS image SQL drill and screenshot
- RESO HTTP 500 retry/failed-queue log
- Blindfolded VoiceOver/NVDA/keyboard defense

## Required evidence format

Record each run with date, branch/commit, URL, container versions, operator,
terminal transcript, screenshots, and pass/fail. Do not edit or delete
existing PostgreSQL listings unless the drill is explicitly authorized.

## BullMQ/RESO gap

No upstream ingestion implementation or real RESO credential/source was
present in the repository. The worker checks `${RESO_API_BASE_URL}/properties`
and fails non-2xx responses; it does not claim to ingest, transform, or
persist an MLS payload. Existing properties are not modified by this worker.
