# SDTV-managed influencer collaboration requests

Visitors browse /influencers and select up to ten creators. A market-specific browser session shortlist carries preferences into /influencer-coverage-request; older influencerId links still work. Social profiles remain visible. The public API returns approved public creator information without private email addresses or user IDs, honors public visibility controls, and marks opted-out creators unavailable for collaboration selection.

The requirements form accepts a shortlist, Help me choose, or both. It collects business/contact details, campaign goal, budget guidance/range, timing, location, deliverables, audience and private notes. It explicitly says SDTV reviews first and selections do not confirm availability or bookings. Existing Turnstile settings are reused; a honeypot, field limits, a stable request ID and an atomic five-requests-per-email/market/hour limit protect submission. Names are resolved canonically on the server; unknown, foreign-market, hidden and opted-out IDs are rejected.

## Review and invitation

Requests are stored in Contact Requests under Influencer Coverage - Business and appear in the existing daily contact summary. Open Respond / history to coordinate with the requester using tracked website conversations. The collaboration review panel shows the original shortlist and recommendation preference.

A super admin can choose or change the invitation list and Prepare invitation draft. This creates one linked collaboration draft, never sends email, and does not mark a request responded. Repeated preparation returns the existing draft. Open Review invitation draft to edit, review recipients and explicitly send through Influencer Communications. Generated drafts contain campaign requirements but omit the requester's private email, phone and internal notes. Each creator receives a separate private invitation through the existing email/website response system. Opt-outs and approval are checked again at send time.

The review panel links creator responses back to the request. Interest/decline/questions are inquiries, not confirmed bookings. SDTV coordinates the requester response and next steps. A shared requester/creator chat, automatic booking/payment, and automated Instagram DMs are outside this first release. Instagram/social profile links remain available.

## Setup and delivery

Run supabase/migrations/20261208120000_managed_influencer_collaboration.sql once in Supabase before deployment. It is repeatable, adds one service-only brief table, and provides atomic submission and draft-preparation functions. It changes no existing contact requests. Existing contact request statuses, tracked conversations, influencer preferences and message delivery remain in use. No new service/account/cron is required.

Public submissions create no influencer messages or conversations. Admin notification and requester acknowledgment emails are best-effort, attempted once after persistence, with stable provider keys. Notification failures do not lose the saved brief; the existing daily digest still covers it. Requests and invitation drafts are deduplicated independently. Receipt/reference IDs do not grant access to private requests.

Tests cover canonical IDs, field/selection limits, opt-outs, market boundaries, private grants, retries, draft-only preparation, tracked send integration, shortlist persistence and public requirements submission. QA sends no actual emails.
