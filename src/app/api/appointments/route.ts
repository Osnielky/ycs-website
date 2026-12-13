import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { sendAppointmentEmail } from "@/lib/email";
import { sendClinicAlert } from "@/lib/alerts";
import { channelOf } from "@/lib/lead-source";
import { leadSourceSchema, sourceColumns } from "@/lib/lead-source-server";

const schema = z.object({
  name:           z.string().min(2),
  phone:          z.string().min(7),
  procedure:      z.string().optional(),
  type:           z.enum(["asap", "scheduled"]),
  scheduled_date: z.string().optional(), // "YYYY-MM-DD"
  scheduled_time: z.string().optional(), // "9:00 AM"
  source:         leadSourceSchema,
});

const getSupabase = () => createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid data", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { name, phone, procedure, type, scheduled_date, scheduled_time, source } = parsed.data;

    // ── 1. Find existing lead by phone, or create a new one ──────────────────
    let leadId: string;

    const { data: existing } = await getSupabase()
      .from("leads")
      .select("id")
      .eq("phone", phone)
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      leadId = existing.id;
      console.log(`[YCS Appt] Existing lead ${leadId} matched by phone ${phone}`);
    } else {
      const row = {
        name,
        phone,
        procedure: procedure ?? null,
        created_at: new Date().toISOString(),
      };
      let { data: newLead, error: leadErr } = await getSupabase()
        .from("leads")
        .insert([{ ...row, ...sourceColumns(source) }])
        .select("id")
        .single();
      if (leadErr && source) {
        // Source columns missing (migration 003 not run): keep the lead, drop the source.
        console.error("[YCS Appt] Insert with source failed, retrying without:", leadErr.message);
        ({ data: newLead, error: leadErr } = await getSupabase()
          .from("leads")
          .insert([row])
          .select("id")
          .single());
      }

      if (leadErr || !newLead) {
        console.error("[YCS Appt] Lead creation error:", leadErr?.message);
        return NextResponse.json({ error: "Failed to save lead" }, { status: 500 });
      }

      leadId = newLead.id;
      console.log(`[YCS Appt] New lead created: ${leadId}`);
    }

    // ── 2. Create the appointment ─────────────────────────────────────────────
    const { data: appt, error: apptErr } = await getSupabase()
      .from("appointments")
      .insert([{
        lead_id:        leadId,
        procedure:      procedure ?? null,
        type,
        scheduled_date: scheduled_date ?? null,
        scheduled_time: scheduled_time ?? null,
        status:         "pending",
        created_at:     new Date().toISOString(),
      }])
      .select("id")
      .single();

    if (apptErr || !appt) {
      console.error("[YCS Appt] Appointment creation error:", apptErr?.message);
      return NextResponse.json({ error: "Failed to create appointment" }, { status: 500 });
    }

    console.log(
      `[YCS Appt] ${type.toUpperCase()} | ${name} (${phone}) | ${procedure ?? "—"} | appt: ${appt.id}`
    );

    // Text the front desk. Awaited so Cloud Run doesn't cut it off; it has a
    // short timeout and never throws.
    await sendClinicAlert({
      name,
      phone,
      kind: type === "asap" ? "call-me-now" : "appointment",
      channel: source ? channelOf(source) : undefined,
    });

    // Fire-and-forget — never blocks the response
    sendAppointmentEmail({
      name,
      phone,
      procedure,
      type,
      scheduled_date: scheduled_date,
      scheduled_time: scheduled_time,
    });

    return NextResponse.json({ success: true, appointment_id: appt.id });

  } catch (err) {
    console.error("[YCS Appt] Unexpected error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
