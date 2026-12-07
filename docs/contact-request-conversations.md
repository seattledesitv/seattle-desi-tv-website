# Tracked contact-request responses

Studio → Contact Requests → Respond opens the in-site rich text composer and complete conversation history. Send response email saves a durable message before provider delivery. Statuses distinguish queued, sending, sent (provider acceptance), failed and received. Merely opening a conversation does not mark the request responded. Accepted outgoing mail marks only new/reviewing requests responded; onboarding and closed states are preserved.

Every outgoing email includes a private Respond on the website link, valid for 30 days. Contacts need no account. The link grants access to that request's sent/received conversation only; anyone holding it can read and reply, so it must not be forwarded. The token is in the URL fragment, sent to the API in an Authorization header, stored as a hash for lookup, and never included in public listings. The outgoing frozen email payload is restricted to the service role. A changed contact email invalidates older links. Admins can revoke existing links; sending a new message issues a fresh one.

Website replies are saved with timestamps and set Needs reply on the request card. Use Refresh to see new replies. Direct replies sent to an ordinary email inbox are not imported: the email asks recipients to use the website button. No new receiving domain or webhook is required. Read receipts and inbox delivery are not claimed.

## Database setup

Run supabase/migrations/20261206200000_contact_request_conversations.sql in the existing Supabase project before deployment. It is repeatable and adds private conversation/message/reply-link tables plus service-only transactional functions. No existing contacts are changed by the migration. All direct anonymous/authenticated table access and function execution are revoked; only the server service role accesses them after admin or secure-link verification. Existing RESEND_API_KEY, RESEND_FROM_EMAIL and Supabase service-role configuration are reused.

## Delivery and retries

An unchanged retry reuses the client message ID, stored payload and Resend idempotency key. Queue leases prevent concurrent claims. Automatic/provider retries stop before 24 hours; after 23 hours an unconfirmed message is failed and requires checking provider logs before intentionally composing another email. A queued message is cancelled if the contact email changes. Admins can Retry this email on failed entries or Retry queued emails for the market. The existing daily influencer mail job also processes a pending contact message; no additional Vercel cron is added. Revoking links does not recall an email or delete history.

Public reply submission is transactional, idempotent by message ID and limited to ten replies per conversation per hour. Original contact messages and plain text replies are escaped; admin rich text is sanitized on the server and again when displayed. Conversations remain scoped to the current market. Retention follows contact deletion through cascading foreign keys.

## Verification

CI covers SQL migration repeatability, restricted grants, foreign-market rejection, duplicate sends/replies, delivery leases and provider windows, email-change/expired-link rejection, and needs-reply tracking. Unit tests verify sanitization, canonical recipients, frozen retries and changed-email protection. Browser tests cover composing, failure/retry, history and secure website replies without sending real emails.

## Daily admin summary

The existing daily admin digest now includes new contact request details and new website conversation replies from its previous 24-hour reporting window. Sections include name, email, phone, request type, current status, received time, a plain text preview (up to 1,000 characters), and an authenticated link opening that request conversation. New contacts and replies contribute to the subject update count and delivery archive counts, and appear in the Studio activity report too. Queries are market-scoped and use inclusive start/exclusive end dates. Section failures are reported without suppressing the rest of the digest. This monitors website submissions and website replies; it does not monitor an email inbox. The existing digest schedule/recipient is reused; no new SQL or cron is needed.
