/**
 * Text-message alert to the clinic's own phones when a lead comes in, so the
 * front desk can call back within minutes instead of when someone checks email.
 *
 * Sent through Twilio's REST API. Does nothing until all of these are set:
 *   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN
 *   TWILIO_FROM          a Twilio number (+1305…) or a Messaging Service SID (MG…)
 *   CLINIC_ALERT_PHONES  staff numbers in +1… form, separated by ";" or spaces
 *
 * The text carries only the name, phone and channel. The procedure and message
 * are health information and stay in the email and the admin page.
 */

const TIMEOUT_MS = 5000;

function recipients(): string[] {
  return (process.env.CLINIC_ALERT_PHONES ?? "")
    .split(/[;,\s]+/)
    .map((p) => p.trim())
    .filter((p) => /^\+\d{8,15}$/.test(p));
}

/** One line of text with control characters removed and a length cap. */
function oneLine(value: string, max: number): string {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);
}

export function clinicAlertsEnabled(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      process.env.TWILIO_FROM &&
      recipients().length,
  );
}

/**
 * Returns how many alerts were accepted. Never throws: an alert is a courtesy
 * on top of the saved lead and the email, and must not fail the request.
 */
export async function sendClinicAlert(lead: {
  name: string;
  phone: string;
  kind: "lead" | "call-me-now" | "appointment";
  channel?: string;
}): Promise<number> {
  if (!clinicAlertsEnabled()) return 0;

  const sid = process.env.TWILIO_ACCOUNT_SID!;
  const from = process.env.TWILIO_FROM!;
  const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString("base64");

  const headline =
    lead.kind === "call-me-now"
      ? "YCS: patient asked for a call NOW"
      : lead.kind === "appointment"
        ? "YCS: new consultation request"
        : "YCS: new website lead";
  const body = [
    headline,
    `${oneLine(lead.name, 60)} · ${oneLine(lead.phone, 25)}`,
    lead.channel ? `Source: ${oneLine(lead.channel, 40)}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const results = await Promise.allSettled(
    recipients().map(async (to) => {
      const params = new URLSearchParams({ To: to, Body: body });
      params.set(from.startsWith("MG") ? "MessagingServiceSid" : "From", from);
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`Twilio ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }),
  );

  let sent = 0;
  for (const r of results) {
    if (r.status === "fulfilled") sent++;
    else console.error("[YCS Alert] Text alert FAILED:", r.reason instanceof Error ? r.reason.message : r.reason);
  }
  return sent;
}
