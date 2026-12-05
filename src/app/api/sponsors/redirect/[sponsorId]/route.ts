import { z } from "zod";

import { demoSponsors } from "@/lib/demo-data";
import { isDemoModeEnabled } from "@/lib/demo-mode";
import { getApprovedSponsorDestination } from "@/lib/sponsors/safe-destination";
import {
  createUserSupabaseClient,
  SupabaseConfigurationError,
} from "@/lib/supabase/server";

const SponsorIdSchema = z.string().uuid();
const noStore = { "Cache-Control": "no-store" };

function redirectToApprovedSponsor(websiteUrl: string | null) {
  const destination = getApprovedSponsorDestination(websiteUrl);
  if (!destination) {
    return Response.json({ error: "Sponsor destination is unavailable." }, {
      status: 404,
      headers: noStore,
    });
  }

  return new Response(null, {
    status: 302,
    headers: {
      ...noStore,
      Location: destination.toString(),
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sponsorId: string }> },
) {
  const { sponsorId } = await params;
  if (!SponsorIdSchema.safeParse(sponsorId).success) {
    return Response.json({ error: "Sponsor was not found." }, {
      status: 404,
      headers: noStore,
    });
  }

  if (isDemoModeEnabled()) {
    const sponsor = demoSponsors.find((candidate) => candidate.sponsor_id === sponsorId);
    return redirectToApprovedSponsor(sponsor?.website_url ?? null);
  }

  let supabase;
  try {
    supabase = await createUserSupabaseClient();
  } catch (error) {
    if (!(error instanceof SupabaseConfigurationError)) {
      throw error;
    }

    console.error("Sponsor redirect is unavailable because server configuration is incomplete.");
    return Response.json({ error: "Sponsor destination is temporarily unavailable." }, {
      status: 503,
      headers: noStore,
    });
  }

  const { data, error } = await supabase
    .from("sponsors")
    .select("website_url")
    .eq("id", sponsorId)
    .eq("status", "active")
    .maybeSingle();

  if (error) {
    console.error("Sponsor destination lookup failed.", { code: error.code });
    return Response.json({ error: "Sponsor destination is temporarily unavailable." }, {
      status: 503,
      headers: noStore,
    });
  }

  if (!data) {
    return Response.json({ error: "Sponsor was not found." }, {
      status: 404,
      headers: noStore,
    });
  }

  return redirectToApprovedSponsor(data.website_url);
}
