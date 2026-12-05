import assert from "node:assert/strict";
import { test } from "node:test";

import { PropertyRecordListSchema, SponsorRecordSchema } from "../src/lib/properties/schema";
import { demoProperties, demoSponsors } from "../src/lib/demo-data";

test("read-only demo data matches the local approved sample records", () => {
  assert.equal(PropertyRecordListSchema.parse(demoProperties).length, 3);
  assert.deepEqual(
    demoSponsors.map((sponsor) => SponsorRecordSchema.parse(sponsor).sponsor_id),
    [
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    ],
  );
});
