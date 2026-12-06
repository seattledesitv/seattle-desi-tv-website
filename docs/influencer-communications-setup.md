# Influencer profiles and communications

Studio → Influencer Directory provides shared profile/photo editing and directory order (lower numbers first, then name/ID). My Influencer Profile lets verified account holders edit linked profiles or unclaimed profiles matching their verified email. A profile claimed by another account cannot be taken over. Existing claim moderation is retained. Owners cannot alter account identity, approval metadata, market or directory order.

Super admins can select all eligible recipients, filter/select a subset or exclude individuals; compose rich-text announcements, collaboration invitations, rate requests and versioned policy updates; save drafts, send tests to themselves and review the exact recipient list before sending private individual emails. Recipients use My Influencer Communications or email replies. Collaboration interest, structured rates, and explicit policy-version acknowledgements are stored separately from delivery states. Private SDTV notes never reach recipients. Filter conversations and start a new message to nonresponders/interested creators. Automatic follow-up sequences and scheduled campaigns are outside this release.

## Setup before deployment

1. Run supabase/migrations/20261206150000_influencer_profiles_and_communications.sql. It adds order/preferences and protected profile fields, private communications/outbox/assets tables with RLS, service-only atomic queue/reply/retry/lease functions, and the private influencer-private bucket. It sends no email.
2. Keep the existing event-posters bucket public. Public profile photos and body images use unique influencers/<site>/<user>/ paths. Documents/rate cards use the separate private bucket.
3. Keep the existing server-only RESEND_API_KEY, SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_SECRET_KEY), public Supabase configuration and CRON_SECRET.
4. Add a Resend receiving subdomain, such as reply.seattledesitv.com. Publish only the MX records supplied for that subdomain; preserve root-domain MX records and existing mail accounts.
5. Set INFLUENCER_REPLY_DOMAIN to the verified receiving domain on production and staging Vercel projects. Optionally set INFLUENCER_FROM_EMAIL to a verified sending identity; otherwise RESEND_FROM_EMAIL is reused.
6. Add a Resend webhook at https://www.seattledesitv.com/api/webhooks/influencer-email for email.received, email.delivered, email.bounced, email.complained and email.failed. Set its signing secret as INFLUENCER_WEBHOOK_SECRET on both projects.
7. Production and staging currently share Supabase. One production webhook is sufficient for the shared database; do not duplicate inbound processing. Separate databases need separate routing/secrets.
8. Redeploy after environment updates. Drafts and profile editing work before mail setup; outgoing sending and test emails reuse the existing RESEND_API_KEY, RESEND_FROM_EMAIL and RESEND_REPLY_TO. The receiving domain and webhook secret enable automatic email reply capture and delivery events; until then, email replies go to the existing mailbox while portal replies are stored immediately.
9. Use Send test to myself. A live reply test needs a controlled influencer account, an explicitly authorized send to it, a reply from that mailbox and portal/delivery verification. No real influencer email is sent by migration, deployment or automated tests.

## Authorization and storage

Components → hooks → services → API repositories. Server routes verify Supabase users, resolve market and check admins.user_id membership. Exact super_admin is required for communications; ordinary admins retain profile editing. Claimed profiles require their linked user, and unclaimed profiles require a verified matching email. New private tables have read-only RLS policies; authenticated server services authorize mutations. Recipient APIs exclude bulk recipient lists, reply tokens, frozen email payloads and private notes.

Browser uploads allow JPG/PNG/WebP/GIF images and PDF/text/image documents up to 3 MB per file, five documents per message. This stays within the hosting request limit. Inbound email accepts supported files up to 10 MB each and 15 MB aggregate; omitted files are noted. Document access is checked before issuing a five-minute signed URL. Images and formatted content are sanitized; executable tags/handlers and unsafe URLs are removed.

## Delivery and recovery

The queue freezes separate recipient conversations and is idempotent. Each send uses a stable outbox key, frozen payload and database lease. Attachment fetch URLs are frozen once for 48 hours, longer than the retry window, so each recipient does not duplicate attachment bytes in the database; interactive document downloads still expire after five minutes. After 23 hours an ambiguous send becomes uncertain rather than risking duplicate delivery beyond Resend's 24-hour idempotency window. Uncertain sends require provider inspection. Confirmed failed deliveries have explicit idempotent retry preserving the original attempt. Bounces/complaints suppress subsequent email.

The active Studio screen drains bounded batches; Resume delivery continues interrupted work. A daily Vercel cron at 16:45 UTC provides recovery if the browser closes. This does not promise immediate background delivery for every queued email. Preferences distinguish announcements/policies from collaboration/rate requests and are rechecked before first delivery.

Webhook signatures use the exact body, HMAC-SHA256, constant-time comparison and a five-minute timestamp window following Svix. Inbound routing requires a random private reply token and a matching sender. Event/provider IDs deduplicate retries. Incoming content is sanitized and supported documents copied to private storage. Free-text email is recorded as a reply, not guessed into a price or policy acknowledgement. Portal views are recorded as portal views, not evidence of an email read.

## Verification

The influencer workflow checks SQL authorization, private recipient/thread isolation, notes, queue deduplication, leases/retry windows, atomic replies and migration repeatability. Unit tests cover sanitizer, validation, purpose-specific responses and webhook signatures. Browser fixtures cover selection/exclusion, opted-out recipients, profile/photo/order edits and rich-text images. Existing event/press-release regressions, lint, TypeScript and production build remain required.

Live DNS/provider/mailbox verification is pending external configuration and a controlled test recipient. Local npm dependency installation failed TLS negotiation with the registry; reproducible installation and full checks run in GitHub Actions. No new npm dependencies were added.

Every outgoing and test email includes a prominent Respond on the website button plus an Update my profile/contact preferences link. Private conversation links survive password login, signup confirmation and magic-link login using a strict allowlist of influencer return routes. Existing default login destinations are preserved. Portal responses are the primary tracked channel, and work with the existing outgoing Resend setup without inbound-domain configuration.
