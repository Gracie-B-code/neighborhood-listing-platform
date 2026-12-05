import { z } from "zod";

export const SponsorPlacementSchema = z.literal("property_listing");

const ZipCodeSchema = z.string().regex(/^\d{5}$/);

export const SponsorCandidateSchema = z.object({
  campaign_id: z.string().uuid(),
  sponsor_id: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  website_url: z.string().url().max(2048).nullable(),
  claims: z.array(z.string().trim().min(1).max(500)).max(20),
  sponsor_status: z.enum(["draft", "pending", "active", "rejected"]),
  approval_status: z.enum(["pending", "approved", "rejected"]),
  is_active: z.boolean(),
  placement: SponsorPlacementSchema,
  starts_at: z.string().datetime({ offset: true }),
  ends_at: z.string().datetime({ offset: true }),
  primary_zip_code: ZipCodeSchema,
  coverage_zip_codes: z.array(ZipCodeSchema).min(1).max(50),
  priority: z.number().int().min(-1000).max(1000),
}).strict().refine(
  (candidate) => (
    candidate.coverage_zip_codes.includes(candidate.primary_zip_code)
    && new Set(candidate.coverage_zip_codes).size === candidate.coverage_zip_codes.length
  ),
  "Coverage ZIPs must be unique and include the primary ZIP.",
);

export const SponsorCandidateListSchema = z.array(SponsorCandidateSchema).max(500);

export type SponsorCandidate = z.infer<typeof SponsorCandidateSchema>;

export type SponsorSelectionContext = {
  placement: z.infer<typeof SponsorPlacementSchema>;
  zip_code: string;
  now: Date;
  rotation_key: string;
};

function stableHash(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function selectSponsor(
  context: SponsorSelectionContext,
  candidates: readonly SponsorCandidate[],
): SponsorCandidate | null {
  const zip = context.zip_code.match(/^\d{5}(?:-\d{4})?$/);
  if (!zip) {
    throw new RangeError("Sponsor selection requires a valid ZIP code.");
  }

  const now = context.now.getTime();
  if (!Number.isFinite(now)) {
    throw new RangeError("Sponsor selection requires a valid clock value.");
  }
  if (context.rotation_key.trim().length === 0) {
    throw new RangeError("Sponsor selection requires a stable rotation key.");
  }

  const baseZip = context.zip_code.slice(0, 5);
  const eligible = candidates.flatMap((candidate) => {
    const startsAt = Date.parse(candidate.starts_at);
    const endsAt = Date.parse(candidate.ends_at);
    const isInDateRange = Number.isFinite(startsAt)
      && Number.isFinite(endsAt)
      && startsAt <= now
      && now < endsAt;
    const matchesPlacement = candidate.placement === context.placement;
    const isApprovedAndActive = candidate.sponsor_status === "active"
      && candidate.approval_status === "approved"
      && candidate.is_active;

    if (
      !isInDateRange
      || !matchesPlacement
      || !isApprovedAndActive
      || !candidate.coverage_zip_codes.includes(baseZip)
    ) {
      return [];
    }

    return [{
      candidate,
      locationRank: candidate.primary_zip_code === baseZip ? 0 : 1,
    }];
  });

  if (eligible.length === 0) {
    return null;
  }

  const bestLocationRank = Math.min(...eligible.map(({ locationRank }) => locationRank));
  const bestPriority = Math.max(
    ...eligible
      .filter(({ locationRank }) => locationRank === bestLocationRank)
      .map(({ candidate }) => candidate.priority),
  );
  const tied = eligible
    .filter(({ locationRank, candidate }) => (
      locationRank === bestLocationRank && candidate.priority === bestPriority
    ))
    .map(({ candidate }) => candidate)
    .sort((left, right) => (
      left.campaign_id < right.campaign_id
        ? -1
        : left.campaign_id > right.campaign_id
          ? 1
          : 0
    ));

  const rotationIndex = stableHash(`${context.placement}:${context.rotation_key}`) % tied.length;
  return tied[rotationIndex];
}
