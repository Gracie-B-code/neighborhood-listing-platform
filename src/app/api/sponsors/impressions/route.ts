import { z } from "zod";

import { isDemoModeEnabled } from "@/lib/demo-mode";
import {
  createUserSupabaseClient,
  SupabaseConfigurationError,
} from "@/lib/supabase/server";

const ImpressionInputSchema = z.object({
  campaign_id: z.string().uuid(),
  sponsor_id: z.string().uuid(),
  placement: z.literal("property_listing"),
  page_context: z.literal("property_results"),
}).strict();

const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, {
      status: 400,
      headers: noStore,
    });
  }

  const parsed = ImpressionInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Sponsor impression payload is invalid." }, {
      status: 400,
      headers: noStore,
    });
  }

  if (isDemoModeEnabled()) {
    return new Response(null, { status: 204, headers: noStore });
  }

  let supabase;
  try {
    supabase = await createUserSupabaseClient();
  } catch (error) {
    if (!(error instanceof SupabaseConfigurationError)) {
      throw error;
    }

    console.error("Sponsor impressions are unavailable because server configuration is incomplete.");
    return Response.json({ error: "Sponsor impressions are temporarily unavailable." }, {
      status: 503,
      headers: noStore,
    });
  }

  const { error } = await supabase
    .from("sponsor_impressions")
    .insert(parsed.data);

  if (error) {
    console.error("Sponsor impression insert failed.", { code: error.code });
    return Response.json({ error: "Sponsor impression could not be recorded." }, {
      status: 503,
      headers: noStore,
    });
  }

  return new Response(null, { status: 204, headers: noStore });
}
