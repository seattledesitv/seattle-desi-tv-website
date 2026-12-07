import type { SupabaseClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import type { ContactRequest, OnboardingRecipient } from "../types";

export async function loadHandoffTeam(db: SupabaseClient, siteId: string): Promise<OnboardingRecipient[]> {
  const { data, error } = await db.from("team_members").select("id,name,email,title").eq("site_id",siteId).order("name");
  if (error) throw Error("Could not load the site's team directory: " + error.message);
  return data || [];
}
export async function loadHandoffRequests(db: SupabaseClient, siteId: string, ids: string[]): Promise<ContactRequest[]> {
  const { data, error } = await db.from("contact_requests").select("id,name,email,phone,interest,message,source,status,created_at,updated_at").eq("site_id",siteId).in("id",ids);
  if (error) throw Error("Could not load the selected contact requests: " + error.message);
  return data || [];
}
export async function deliverHandoffEmail(payload: { to: string[]; replyTo: string; subject: string; html: string; text: string }, idempotencyKey: string) {
  if (!process.env.RESEND_API_KEY) throw Error("Email sending is not configured.");
  const result = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: process.env.RESEND_FROM_EMAIL || "Seattle Desi TV <updates@seattledesitv.com>",
    ...payload,
  }, { idempotencyKey });
  if (result.error) throw Error(result.error.message || "Email delivery could not be confirmed. Retry this handoff without changing it.");
  if (!result.data?.id) throw Error("Email delivery could not be confirmed. Retry this handoff without changing it.");
  return result.data.id;
}
