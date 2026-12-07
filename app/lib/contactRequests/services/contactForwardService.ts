import { createHash } from "node:crypto";
import { buildHandoffEmail, resolveHandoffSelection, validateHandoff, validTeamEmail } from "../forwarding";
import type { ContactRequest, OnboardingRecipient, HandoffPreview } from "../types";

export type HandoffContext = { siteId: string; siteName: string; siteShortName: string; hostname: string; timezone: string; actorId: string; actorEmail: string };
export type HandoffDependencies = {
  loadRequests: (siteId: string, ids: string[]) => Promise<ContactRequest[]>;
  loadTeam: (siteId: string) => Promise<OnboardingRecipient[]>;
  deliver: (payload: { to: string[]; replyTo: string; subject: string; html: string; text: string }, key: string) => Promise<string>;
};
export async function prepareContactHandoff(context: HandoffContext, raw: Record<string,unknown>, dependencies: HandoffDependencies): Promise<HandoffPreview> {
  const input = validateHandoff(raw);
  const [requests, team] = await Promise.all([dependencies.loadRequests(context.siteId,input.request_ids), dependencies.loadTeam(context.siteId)]);
  const selected = resolveHandoffSelection(input,requests,team);
  const email = buildHandoffEmail({ ...selected, siteName:context.siteName,siteShortName:context.siteShortName,hostname:context.hostname,senderEmail:context.actorEmail,subject:input.subject,note:input.note,timezone:context.timezone });
  const fingerprint = createHash("sha256").update(JSON.stringify({ site:context.siteId,actor:context.actorId,recipients:selected.recipients,email })).digest("hex");
  return { ...email, fingerprint, prepared_at:new Date().toISOString(),request_ids:selected.requests.map(row=>row.id),recipients:selected.recipients,request_count:selected.requests.length };
}
export async function sendContactHandoff(context: HandoffContext, raw: Record<string,unknown>, dependencies: HandoffDependencies) {
  const time = Date.parse(String(raw.prepared_at || ""));
  if (!Number.isFinite(time) || Date.now()-time>60*60*1000 || time>Date.now()+5*60*1000) throw Error("This preview expired. Review the email again before sending.");
  const preview = await prepareContactHandoff(context,raw,dependencies);
  if (preview.fingerprint !== raw.fingerprint) throw Error("The selected requests or team details changed. Review the email again before sending.");
  if (!validTeamEmail(context.actorEmail)) throw Error("A valid administrator email is required for replies.");
  const input = validateHandoff(raw);
  const key = ["contact-onboarding",context.siteId,context.actorId,input.batch_id].join("/");
  const emailId = await dependencies.deliver({to:preview.recipients.map(row=>row.email),replyTo:context.actorEmail,subject:preview.subject,html:preview.html,text:preview.text},key);
  return { email_id:emailId,request_count:preview.request_count,recipient_count:preview.recipients.length };
}
