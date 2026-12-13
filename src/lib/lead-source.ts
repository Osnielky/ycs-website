/**
 * Where a lead came from: the page the form was on, the page the visitor first
 * landed on, the site that sent them, and any ad-campaign tags on that first URL.
 *
 * Kept first-party only: it is stored in the visitor's own browser, sent to our
 * own /api/leads and /api/appointments, and never passed to an analytics service.
 * (Page paths can name a procedure, which is health information.)
 */

export type LeadForm = "hero" | "contact" | "footer" | "consultation_modal";

export type LeadSource = {
  form?: string;
  page?: string;
  landingPage?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  gclid?: string;
  fbclid?: string;
};

type FirstTouch = Omit<LeadSource, "form" | "page"> & { at: number };

const KEY = "ycs_first_touch";
const TTL_MS = 30 * 24 * 60 * 60 * 1000; // a first visit counts for 30 days
const MAX = 300;

const clip = (v: string | null | undefined) => (v ? v.slice(0, MAX) : undefined);

function read(): FirstTouch | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FirstTouch;
    return typeof parsed.at === "number" && Date.now() - parsed.at < TTL_MS ? parsed : null;
  } catch {
    return null; // storage blocked or corrupted: carry on without it
  }
}

function fromCurrentPage(): FirstTouch {
  const q = new URLSearchParams(window.location.search);
  let referrer: string | undefined;
  try {
    // Only an outside site counts; moving between our own pages is not a source.
    if (document.referrer && new URL(document.referrer).host !== window.location.host) {
      referrer = clip(document.referrer.split("?")[0]);
    }
  } catch {
    /* malformed referrer */
  }
  return {
    at: Date.now(),
    landingPage: clip(window.location.pathname),
    referrer,
    utmSource: clip(q.get("utm_source")),
    utmMedium: clip(q.get("utm_medium")),
    utmCampaign: clip(q.get("utm_campaign")),
    utmTerm: clip(q.get("utm_term")),
    utmContent: clip(q.get("utm_content")),
    gclid: clip(q.get("gclid")),
    fbclid: clip(q.get("fbclid")),
  };
}

/** Remember how this visitor arrived. Call once per page load; later calls keep the first. */
export function captureFirstTouch(): void {
  if (typeof window === "undefined" || read()) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(fromCurrentPage()));
  } catch {
    /* storage blocked */
  }
}

/** The source to send along with a lead from `form`. */
export function getLeadSource(form: LeadForm): LeadSource {
  if (typeof window === "undefined") return { form };
  const { at: _at, ...first } = read() ?? fromCurrentPage();
  void _at;
  return { ...first, form, page: clip(window.location.pathname) };
}

/**
 * A plain-language channel for a source, e.g. "Google Ads" or "Organic search".
 * Pure, so the server can label a lead the same way everywhere.
 */
export function channelOf(s: LeadSource | null | undefined): string {
  if (!s) return "Unknown";
  const medium = (s.utmMedium ?? "").toLowerCase();
  const source = (s.utmSource ?? "").toLowerCase();
  const paid = /cpc|ppc|paid|ads?$|display/.test(medium);
  const ref = (s.referrer ?? "").toLowerCase();

  if (s.gclid || (paid && /google|adwords/.test(source))) return "Google Ads";
  if (paid && /facebook|instagram|meta|fb|ig/.test(source)) return "Meta Ads";
  if (paid && /tiktok/.test(source)) return "TikTok Ads";
  if (paid) return "Paid";
  if (medium === "email" || source === "email") return "Email";
  if (s.fbclid || /facebook\.|instagram\.|tiktok\.|youtube\.|t\.co\/|twitter\.|x\.com|pinterest\./.test(ref) ||
      /social/.test(medium) || /^(facebook|instagram|tiktok|youtube|fb|ig)$/.test(source)) {
    return "Social";
  }
  if (/google\.[a-z.]+\/(maps|local)|business\.google|maps\.google/.test(ref) || /gbp|gmb|google[-_ ]?business|maps/.test(source)) {
    return "Google Business Profile";
  }
  if (/google\.|bing\.|yahoo\.|duckduckgo\.|brave\./.test(ref)) return "Organic search";
  if (source) return `Campaign: ${s.utmSource}`;
  if (ref) return "Referral";
  return "Direct";
}
