import assert from "node:assert/strict";
import { test } from "node:test";

import {
  SponsorCandidateSchema,
  selectSponsor,
  type SponsorCandidate,
  type SponsorSelectionContext,
} from "../src/lib/sponsors/select-sponsor";
import { demoProperties, demoSponsorCampaigns } from "../src/lib/demo-data";

const now = new Date("2026-12-04T20:00:00.000Z");
const context: SponsorSelectionContext = {
  placement: "property_listing",
  zip_code: "90001",
  now,
  rotation_key: "property-1:2026-12-04",
};

function candidate(overrides: Partial<SponsorCandidate> = {}): SponsorCandidate {
  return SponsorCandidateSchema.parse({
    campaign_id: "d1111111-1111-4111-8111-111111111111",
    sponsor_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    name: "Fictional Oak Market",
    category: "Grocery",
    website_url: "https://oak-market.example.invalid",
    claims: ["Synthetic sponsor example"],
    sponsor_status: "active",
    approval_status: "approved",
    is_active: true,
    placement: "property_listing",
    starts_at: "2026-12-01T00:00:00.000Z",
    ends_at: "2026-12-10T00:00:00.000Z",
    primary_zip_code: "90001",
    coverage_zip_codes: ["90001", "90002"],
    priority: 10,
    ...overrides,
  });
}

test("selects an exact ZIP match ahead of a higher-priority nearby campaign", () => {
  const nearby = candidate({
    campaign_id: "d2222222-2222-4222-8222-222222222222",
    sponsor_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    primary_zip_code: "90002",
    coverage_zip_codes: ["90001", "90002"],
    priority: 100,
  });

  assert.equal(selectSponsor(context, [nearby, candidate()])?.campaign_id, candidate().campaign_id);
});

test("selects an approved campaign for a configured nearby ZIP", () => {
  const nearby = candidate({
    primary_zip_code: "90002",
    coverage_zip_codes: ["90001", "90002"],
  });

  assert.equal(selectSponsor(context, [nearby])?.campaign_id, nearby.campaign_id);
});

test("rejects inactive sponsors, unapproved campaigns, and inactive campaigns", () => {
  assert.equal(selectSponsor(context, [candidate({ sponsor_status: "pending" })]), null);
  assert.equal(selectSponsor(context, [candidate({ approval_status: "pending" })]), null);
  assert.equal(selectSponsor(context, [candidate({ is_active: false })]), null);
});

test("uses a start-inclusive and end-exclusive campaign window", () => {
  assert.equal(
    selectSponsor({ ...context, now: new Date("2026-12-01T00:00:00.000Z") }, [candidate()])?.campaign_id,
    candidate().campaign_id,
  );
  assert.equal(
    selectSponsor({ ...context, now: new Date("2026-12-10T00:00:00.000Z") }, [candidate()]),
    null,
  );
});

test("excludes campaigns that have not started yet", () => {
  const upcoming = candidate({ starts_at: "2026-12-05T00:00:00.000Z" });

  assert.equal(selectSponsor(context, [upcoming]), null);
});

test("resolves equal-priority ties deterministically, independent of input order", () => {
  const first = candidate();
  const second = candidate({
    campaign_id: "d2222222-2222-4222-8222-222222222222",
    sponsor_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    name: "Imaginary Garden Co-op",
  });

  assert.equal(
    selectSponsor(context, [first, second])?.campaign_id,
    selectSponsor(context, [second, first])?.campaign_id,
  );
});

test("returns no sponsor when the ZIP is not in the approved coverage list", () => {
  assert.equal(selectSponsor({ ...context, zip_code: "98001" }, [candidate()]), null);
});

test("returns no sponsor for an empty candidate set", () => {
  assert.equal(selectSponsor(context, []), null);
});

test("normalizes ZIP+4 property contexts to their five-digit coverage ZIP", () => {
  assert.equal(
    selectSponsor({ ...context, zip_code: "90001-1234" }, [candidate()])?.campaign_id,
    candidate().campaign_id,
  );
});

test("rejects campaign records that contain internal notes", () => {
  const result = SponsorCandidateSchema.safeParse({
    ...candidate(),
    internal_notes: "not public",
  });

  assert.equal(result.success, false);
});

test("rejects a campaign placement outside the supported listing placement", () => {
  const result = SponsorCandidateSchema.safeParse({
    ...candidate(),
    placement: "service_listing",
  });

  assert.equal(result.success, false);
});

test("throws for invalid context rather than silently selecting a fallback sponsor", () => {
  assert.throws(() => selectSponsor({ ...context, zip_code: "not-a-zip" }, [candidate()]), RangeError);
  assert.throws(() => selectSponsor({ ...context, rotation_key: " " }, [candidate()]), RangeError);
});

test("the three demo properties select exact, nearby, and house-message outcomes", () => {
  const selectionTime = new Date("2026-12-04T20:00:00.000Z");
  const selectedCampaignIds = demoProperties.map((property) =>
    selectSponsor({
      placement: "property_listing",
      zip_code: property.zip_code,
      now: selectionTime,
      rotation_key: `${property.property_id}:2026-12-04`,
    }, demoSponsorCampaigns)?.campaign_id ?? null,
  );

  assert.deepEqual(selectedCampaignIds, [
    "d1111111-1111-4111-8111-111111111111",
    "d2222222-2222-4222-8222-222222222222",
    null,
  ]);
});
