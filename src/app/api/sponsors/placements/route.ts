import { z } from "zod";

import {
  SponsorCandidateListSchema,
  SponsorPlacementSchema,
} from "@/lib/sponsors/select-sponsor";
import { demoSponsorCampaigns } from "@/lib/demo-data";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import {
  createUserSupabaseClient,
  SupabaseConfigurationError,
} from "@/lib/supabase/server";

const ZipCodeSchema = z.string().regex(/^\d{5}(?:-\d{4})?$/);
const SponsorCampaignRowSchema = z.object({
  id: z.string().uuid(),
  sponsor_id: z.string().uuid(),
  placement: SponsorPlacementSchema,
  approval_status: z.enum(["pending", "approved", "rejected"]),
  is_active: z.boolean(),
  starts_at: z.string().datetime({ offset: true }),
  ends_at: z.string().datetime({ offset: true }),
  primary_zip_code: z.string().regex(/^\d{5}$/),
  coverage_zip_codes: z.array(z.string().regex(/^\d{5}$/)).min(1).max(50),
  priority: z.number().int().min(-1000).max(1000),
  sponsor: z.object({
    id: z.string().uuid(),
    name: z.string(),
    category: z.string(),
    website_url: z.string().nullable(),
    claims: z.array(z.string()),
    status: z.enum(["draft", "pending", "active", "rejected"]),
  }).strict(),
}).strict().superRefine((row, context) => {
  if (row.sponsor.id !== row.sponsor_id) {
    context.addIssue({
      code: "custom",
      path: ["sponsor", "id"],
      message: "Sponsor relationship does not match the campaign.",
    });
  }
});

const noStore = { "Cache-Control": "no-store" };

function parseZipCodes(value: string | null) {
  if (!value) {
    return null;
  }

  const input = value.split(",").map((zip) => zip.trim());
  if (input.length === 0 || input.length > 500 || input.some((zip) => !ZipCodeSchema.safeParse(zip).success)) {
    return null;
  }

  return [...new Set(input.map((zip) => zip.slice(0, 5)))];
}

export async function GET(request: Request) {
  const zipCodes = parseZipCodes(new URL(request.url).searchParams.get("zip_codes"));
  if (!zipCodes) {
    return Response.json({ error: "Provide between 1 and 500 valid ZIP codes." }, {
      status: 400,
      headers: noStore,
    });
  }

  if (isDemoModeEnabled()) {
    const candidates = demoSponsorCampaigns.filter((campaign) =>
      campaign.coverage_zip_codes.some((zip) => zipCodes.includes(zip)),
    );
    return Response.json(SponsorCandidateListSchema.parse(candidates), {
      headers: noStore,
    });
  }

  let supabase;
  try {
    supabase = await createUserSupabaseClient();
  } catch (error) {
    if (!(error instanceof SupabaseConfigurationError)) {
      throw error;
    }

    console.error("Sponsor placements are unavailable because server configuration is incomplete.");
    return Response.json({ error: "Sponsor placements are temporarily unavailable." }, {
      status: 503,
      headers: noStore,
    });
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("sponsor_campaigns")
    .select(
      "id,sponsor_id,placement,approval_status,is_active,starts_at,ends_at,primary_zip_code,coverage_zip_codes,priority,sponsor:sponsors!inner(id,name,category,website_url,claims,status)",
    )
    .eq("placement", "property_listing")
    .eq("approval_status", "approved")
    .eq("is_active", true)
    .eq("sponsor.status", "active")
    .lte("starts_at", now)
    .gt("ends_at", now)
    .overlaps("coverage_zip_codes", zipCodes)
    .limit(501);

  if (error) {
    console.error("Sponsor placement query failed.", { code: error.code });
    return Response.json({ error: "Sponsor placements are temporarily unavailable." }, {
      status: 503,
      headers: noStore,
    });
  }

  if (data.length > 500) {
    console.error("Sponsor placement query exceeded the supported candidate limit.");
    return Response.json({ error: "Too many sponsor placements are configured." }, {
      status: 503,
      headers: noStore,
    });
  }

  const rows = z.array(SponsorCampaignRowSchema).safeParse(data);
  if (!rows.success) {
    console.error("Sponsor placement data did not match the expected database shape.");
    return Response.json({ error: "Sponsor placements are temporarily unavailable." }, {
      status: 500,
      headers: noStore,
    });
  }

  const candidates = rows.data.map((row) => ({
    campaign_id: row.id,
    sponsor_id: row.sponsor_id,
    name: row.sponsor.name,
    category: row.sponsor.category,
    website_url: row.sponsor.website_url,
    claims: row.sponsor.claims,
    sponsor_status: row.sponsor.status,
    approval_status: row.approval_status,
    is_active: row.is_active,
    placement: row.placement,
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    primary_zip_code: row.primary_zip_code,
    coverage_zip_codes: row.coverage_zip_codes,
    priority: row.priority,
  }));
  const result = SponsorCandidateListSchema.safeParse(candidates);
  if (!result.success) {
    console.error("Sponsor placement candidates failed contract validation.");
    return Response.json({ error: "Sponsor placements are temporarily unavailable." }, {
      status: 500,
      headers: noStore,
    });
  }

  return Response.json(result.data, { headers: noStore });
}
