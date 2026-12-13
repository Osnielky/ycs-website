-- ============================================================
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================
-- Where each lead came from. Until this has been run, leads are still saved
-- and emailed exactly as before, just without these columns.

ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS channel       text,  -- "Google Ads", "Organic search", "Direct", …
  ADD COLUMN IF NOT EXISTS source_form   text,  -- hero | contact | footer | consultation_modal
  ADD COLUMN IF NOT EXISTS source_page   text,  -- page the form was submitted from
  ADD COLUMN IF NOT EXISTS landing_page  text,  -- first page of the visitor's first visit
  ADD COLUMN IF NOT EXISTS referrer      text,  -- outside site that sent them
  ADD COLUMN IF NOT EXISTS utm_source    text,
  ADD COLUMN IF NOT EXISTS utm_medium    text,
  ADD COLUMN IF NOT EXISTS utm_campaign  text,
  ADD COLUMN IF NOT EXISTS utm_term      text,
  ADD COLUMN IF NOT EXISTS utm_content   text,
  ADD COLUMN IF NOT EXISTS gclid         text,  -- Google Ads click id
  ADD COLUMN IF NOT EXISTS fbclid        text;  -- Meta click id

CREATE INDEX IF NOT EXISTS leads_channel_idx ON public.leads(channel);

-- Make the API see the new columns straight away.
NOTIFY pgrst, 'reload schema';
