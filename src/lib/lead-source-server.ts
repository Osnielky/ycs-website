import { z } from "zod";
import { channelOf, type LeadSource } from "@/lib/lead-source";

const field = z.string().max(300).optional();

/** Shape of the optional `source` object the forms send with a lead. */
export const leadSourceSchema = z
  .object({
    form: field,
    page: field,
    landingPage: field,
    referrer: field,
    utmSource: field,
    utmMedium: field,
    utmCampaign: field,
    utmTerm: field,
    utmContent: field,
    gclid: field,
    fbclid: field,
  })
  .optional();

/** Database columns for a lead's source (see supabase/migrations/003_lead_source.sql). */
export function sourceColumns(s: LeadSource | undefined) {
  if (!s) return {};
  return {
    channel: channelOf(s),
    source_form: s.form ?? null,
    source_page: s.page ?? null,
    landing_page: s.landingPage ?? null,
    referrer: s.referrer ?? null,
    utm_source: s.utmSource ?? null,
    utm_medium: s.utmMedium ?? null,
    utm_campaign: s.utmCampaign ?? null,
    utm_term: s.utmTerm ?? null,
    utm_content: s.utmContent ?? null,
    gclid: s.gclid ?? null,
    fbclid: s.fbclid ?? null,
  };
}
