import { SITE_KEY, submitLead, supabase, type LeadInput } from "./supabase";

// Google Apps Script web app that emails each inquiry to info@vulturesecurity.ca.
// Code and setup steps: apps-script/Code.gs
const INQUIRY_EMAIL_URL = process.env.NEXT_PUBLIC_INQUIRY_EMAIL_URL || "";

/** True when at least one way of receiving inquiries is set up. */
export const leadsConfigured = Boolean(supabase || INQUIRY_EMAIL_URL);

async function emailLead(lead: LeadInput): Promise<{ ok: boolean }> {
  if (!INQUIRY_EMAIL_URL) return { ok: false };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(INQUIRY_EMAIL_URL, {
      method: "POST",
      // text/plain keeps this a simple request, which Apps Script accepts
      // without a CORS preflight.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ site: SITE_KEY, ...lead, page: window.location.href }),
      redirect: "follow",
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return { ok: Boolean(data?.ok) };
  } catch (err) {
    console.error("Inquiry email failed", err);
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Saves the inquiry to Supabase and emails it to info@, in parallel.
 * Counts as sent if either one worked, so one outage never loses a lead.
 */
export async function deliverLead(lead: LeadInput): Promise<{ ok: boolean }> {
  const [saved, emailed] = await Promise.all([submitLead(lead), emailLead(lead)]);
  return { ok: saved.ok || emailed.ok };
}
