"use client";

import { useEffect, useRef } from "react";

import SponsorBanner from "@/components/SponsorBanner";
import {
  selectSponsor,
  type SponsorCandidate,
} from "@/lib/sponsors/select-sponsor";
import type { Property } from "@/types";

type SponsoredPropertyPlacementProps = {
  property: Property;
  candidates: readonly SponsorCandidate[] | null;
  selectionTime: string;
};

function NeighborhoodMessage({ unavailable }: { unavailable: boolean }) {
  return (
    <aside
      aria-label="Neighborhood message"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
        Neighborhood message
      </p>
      <p className="mt-2 text-sm text-slate-700">
        {unavailable
          ? "Local partner information is temporarily unavailable."
          : "Need more options? Browse the approved neighborhood listings and services."}
      </p>
    </aside>
  );
}

export default function SponsoredPropertyPlacement({
  property,
  candidates,
  selectionTime,
}: SponsoredPropertyPlacementProps) {
  const impressionSentFor = useRef<string | null>(null);
  const placementRef = useRef<HTMLElement | null>(null);
  const selected = candidates === null
    ? null
    : selectSponsor({
        placement: "property_listing",
        zip_code: property.zip_code,
        now: new Date(selectionTime),
        rotation_key: `${property.property_id}:${selectionTime.slice(0, 10)}`,
      }, candidates);

  useEffect(() => {
    if (!selected || impressionSentFor.current === selected.campaign_id) {
      return;
    }

    const node = placementRef.current;
    if (!node) {
      return;
    }

    let sent = false;
    const recordImpression = () => {
      if (sent || impressionSentFor.current === selected.campaign_id) {
        return;
      }

      sent = true;
      impressionSentFor.current = selected.campaign_id;
      void fetch("/api/sponsors/impressions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_id: selected.campaign_id,
          sponsor_id: selected.sponsor_id,
          placement: selected.placement,
          page_context: "property_results",
        }),
        keepalive: true,
      }).then((response) => {
        if (!response.ok) {
          console.error("Sponsor impression could not be recorded.", {
            status: response.status,
          });
        }
      }).catch((error: unknown) => {
        console.error("Sponsor impression request failed.", error);
      });
    };

    if (typeof IntersectionObserver === "undefined") {
      recordImpression();
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        recordImpression();
        observer.disconnect();
      }
    }, { threshold: 0.1 });
    observer.observe(node);

    return () => observer.disconnect();
  }, [selected]);

  if (candidates === null) {
    return <NeighborhoodMessage unavailable />;
  }
  if (!selected) {
    return <NeighborhoodMessage unavailable={false} />;
  }

  return (
    <section
      aria-label="Sponsored neighborhood partner"
      className="mt-4"
      ref={placementRef}
    >
      <SponsorBanner sponsor={selected} />
    </section>
  );
}
