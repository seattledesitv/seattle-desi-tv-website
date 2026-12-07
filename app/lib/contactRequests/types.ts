export type ContactRequest = {
  id: string; name?: string | null; email?: string | null; phone?: string | null;
  interest?: string | null; message?: string | null; source?: string | null;
  status?: string | null; created_at?: string | null; updated_at?: string | null;
};
export type OnboardingRecipient = { id: string; name: string; email: string; title?: string | null };
export type HandoffInput = { request_ids: string[]; recipient_ids: string[]; subject: string; note: string; batch_id: string };
export type HandoffPreview = {
  subject: string; html: string; text: string; fingerprint: string; prepared_at: string;
  request_ids: string[]; recipients: OnboardingRecipient[]; request_count: number;
};
export const MAX_HANDOFF_REQUESTS = 50;
export const MAX_HANDOFF_RECIPIENTS = 10;
