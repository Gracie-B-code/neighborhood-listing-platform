import assert from "node:assert/strict";
import { test } from "node:test";

import { getApprovedSponsorDestination } from "../src/lib/sponsors/safe-destination";

test("allows an HTTPS destination from an approved sponsor record", () => {
  assert.equal(
    getApprovedSponsorDestination("https://example.com/partner")?.toString(),
    "https://example.com/partner",
  );
});

test("rejects missing, malformed, credentialed, and unsafe sponsor destinations", () => {
  for (const value of [
    null,
    "not a URL",
    "javascript:alert(1)",
    "data:text/html,unsafe",
    "http://example.com",
    "https://user:password@example.com",
  ]) {
    assert.equal(getApprovedSponsorDestination(value), null, `expected to reject ${String(value)}`);
  }
});
