import type { ContactRequest, OnboardingRecipient, HandoffInput } from "./types";
import { MAX_HANDOFF_REQUESTS, MAX_HANDOFF_RECIPIENTS } from "./types";

const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export const validTeamEmail = (value: unknown) => typeof value === "string" && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value.trim()) && !/[\r\n]/.test(value);
export function validateHandoff(input: Record<string, unknown>): HandoffInput {
  const ids = (value: unknown, max: number, label: string) => {
    if (!Array.isArray(value) || value.some(id => typeof id !== "string" || !uuid.test(id))) throw Error("Choose valid " + label + ".");
    const result = [...new Set(value as string[])];
    if (!result.length || result.length > max) throw Error("Choose between 1 and " + max + " " + label + ".");
    return result;
  };
  const subject = String(input.subject || "").trim();
  const note = String(input.note || "").trim();
  if (subject.length > 180 || /[\r\n]/.test(subject)) throw Error("Use a subject up to 180 characters without line breaks.");
  if (note.length > 5000) throw Error("The handoff note must be 5000 characters or fewer.");
  if (typeof input.batch_id !== "string" || !uuid.test(input.batch_id)) throw Error("Reopen the handoff form and try again.");
  return { request_ids: ids(input.request_ids, MAX_HANDOFF_REQUESTS, "requests"), recipient_ids: ids(input.recipient_ids, MAX_HANDOFF_RECIPIENTS, "team members"), subject, note, batch_id: input.batch_id };
}
export function resolveHandoffSelection(input: HandoffInput, requests: ContactRequest[], team: OnboardingRecipient[]) {
  const requestMap = new Map(requests.map(row => [row.id, row]));
  const teamMap = new Map(team.map(row => [row.id, row]));
  if (input.request_ids.some(id => !requestMap.has(id))) throw Error("One or more requests are unavailable in this site. Refresh and select them again.");
  if (input.recipient_ids.some(id => !teamMap.has(id) || !validTeamEmail(teamMap.get(id).email))) throw Error("One or more recipients are unavailable in this site's team directory.");
  const chosenRequests = input.request_ids.map(id => requestMap.get(id)).sort((a,b) => a.id.localeCompare(b.id));
  const emails = new Map<string, OnboardingRecipient>();
  for (const id of [...input.recipient_ids].sort()) {
    const member = teamMap.get(id);
    const email = member.email.trim().toLowerCase();
    if (!emails.has(email)) emails.set(email, { ...member, email });
  }
  return { requests: chosenRequests, recipients: [...emails.values()].sort((a,b) => a.email.localeCompare(b.email)) };
}
export function escapeHandoffHtml(value: unknown) {
  return String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
}
export function buildHandoffEmail(options: {
  requests: ContactRequest[]; siteName: string; siteShortName: string; hostname: string;
  senderEmail: string; subject: string; note: string; timezone: string;
}) {
  const { requests, senderEmail, note } = options;
  const esc = escapeHandoffHtml;
  const origin = new URL("https://" + options.hostname).origin;
  const studio = origin + "/studio/contact-requests";
  const subject = options.subject || options.siteShortName + " onboarding handoff — " + requests.length + " contact request" + (requests.length === 1 ? "" : "s");
  const date = (value?: string | null) => {
    if (!value) return "Not provided";
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString("en-US", { timeZone: options.timezone });
  };
  const details = (row: ContactRequest) => [
    ["Name", row.name], ["Email", row.email], ["Phone", row.phone], ["Interest", row.interest],
    ["Status", row.status || "new"], ["Source", row.source], ["Received", date(row.created_at)],
  ];
  const html = '<div style="max-width:720px;margin:auto;font-family:Arial,sans-serif;line-height:1.6;color:#0f172a">' +
    "<h1>" + esc(options.siteName) + " onboarding handoff</h1>" +
    "<p>Please review these contacts, reach out, and coordinate their onboarding or next steps.</p>" +
    "<p><strong>Shared by:</strong> " + esc(senderEmail) + "</p>" +
    (note ? '<div style="padding:16px;background:#fdf2f8;border-radius:12px"><strong>Handoff note</strong><p style="white-space:pre-wrap">' + esc(note) + "</p></div>" : "") +
    requests.map((row,index) => '<section style="margin:20px 0;padding:18px;border:1px solid #e2e8f0;border-radius:12px"><h2>' + (index+1) + ". " + esc(row.name || "Unnamed contact") + "</h2>" +
      details(row).map(([key,value]) => "<p><strong>" + key + ":</strong> " + esc(value || "Not provided") + "</p>").join("") +
      '<p><strong>Original message</strong></p><p style="white-space:pre-wrap">' + esc(row.message || "No message provided.") +
      '</p><p style="font-size:12px;color:#64748b">Request reference: ' + esc(row.id) + "</p></section>").join("") +
    '<p><a href="' + esc(studio) + '">Open Contact Requests in Studio (admin access required)</a></p>' +
    "<p>Please keep these contact details within the onboarding team. You can reply to this email to update " + esc(senderEmail) + ".</p></div>";
  const text = [
    options.siteName + " onboarding handoff",
    "Please review these contacts, reach out, and coordinate their onboarding or next steps.",
    "Shared by: " + senderEmail, note ? "Handoff note:\n" + note : "",
    ...requests.map((row,index) => [
      String(index+1) + ". " + (row.name || "Unnamed contact"),
      ...details(row).map(([key,value]) => key + ": " + (value || "Not provided")),
      "Original message:\n" + (row.message || "No message provided."), "Request reference: " + row.id,
    ].join("\n")),
    "Contact Requests in Studio (admin access required): " + studio,
    "Please keep these contact details within the onboarding team.",
  ].filter(Boolean).join("\n\n");
  if (html.length > 500000) throw Error("This email is too large. Select fewer requests.");
  return { subject, html, text };
}
