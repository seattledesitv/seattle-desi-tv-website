# Contact request onboarding handoffs

Open Studio → Contact Requests. Select requests using their checkboxes, or use Select all shown after filtering. Selections outside the current filter remain visible in the selected count. Up to 50 requests can be included in one email.

Choose Send selected to onboarding team. Select team members for this handoff, optionally add a subject and coordinator note, then choose Review email. Check the recipient addresses and complete message before choosing Send onboarding email. Up to 10 team-directory records may be selected; duplicate email addresses receive one copy.

The email contains each contact's name, email, phone, interest, current status, source, received date, original message and request reference. The email contains all details so recipients can begin onboarding without Studio access. Its Studio link still requires administrator access. Replies go to the administrator who initiated the handoff.

Forwarding does not contact the applicant or alter the request status. Continue using the existing Reviewing, Respond, Call and Close controls as appropriate. New contacts are not automatically sent, and no default recipients are remembered because team selection is explicit each time.

The server verifies administrator access, resolves the active market, reloads the selected contact and team records, rejects missing/foreign-market selections and escapes all message content. It will not send a changed request or changed team address using an old preview; return to editing and review again. Previews expire after one hour.

Unchanged retries within the same reviewed handoff use one Resend idempotency key and a stable payload. An intentional new review after returning to editing uses a new handoff ID. No new database tables, migrations, API keys or packages are required. Existing RESEND_API_KEY and RESEND_FROM_EMAIL are reused. Team members need a valid email in the existing team directory.

Verification: unit/service tests cover validation, private recipient allowlisting, per-market lookups, unchanged retries, changed/expired previews and HTML escaping. Browser tests cover recipient selection, complete email preview, the explicit send action and retry after failure. Existing site tests, lint, TypeScript and production build are required. No real email is sent during these tests; a live mailbox round trip is not claimed.

Each request also has a Shared with onboarding team status button. Use it to record a completed handoff, including one arranged outside the website. The status appears as a blue badge and is available in the Status filter. This manual status action does not send an email.

## Onboarding completion

Use the Onboarding completed button to save completion manually. The emerald status badge and Status filter show completed requests. Opening or refreshing Contact Requests also checks approved team access on the server and persists completion for matching open requests in the current market. It matches trimmed, case-insensitive email only, never names or phone numbers. Volunteer, Internship, RJ and VJ inquiries, plus requests explicitly shared with onboarding, qualify. Sponsorship and other unrelated inquiries are not automatically completed unless explicitly handed off. Closed and completed records stay unchanged. The newest role request for the email must be approved with a team/crew/admin role; simply submitting a profile or having a public team listing is insufficient. A failed check leaves manual status controls usable. This runs on page open/Refresh, not as a background job. No SQL migration or email is involved.
