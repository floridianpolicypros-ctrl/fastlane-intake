# BBRC Review-to-Release Alerts: go-live checklist

Runs on Cloudflare Workers + D1, with a cron every 5 minutes. Tests: `npm test` (16 passing).

## Credentials needed (Carlos)
1. Allo API key with the SMS_SEND scope (Allo app > Settings > Integrations > API)
2. Allo 10DLC: confirm that the +1 561-878-0233 campaign covers automated release/court alerts
3. Google Business Profile API access approved for the Google Cloud project, plus an OAuth refresh token
   (Pub/Sub topic; grant publish to mybusiness-api-pubsub@system.gserviceaccount.com).
   Google's notice: re-verify Pub/Sub topic ownership before Dec 15, 2026.
4. Gmail OAuth refresh token for bailbondreleasecenter@gmail.com (sending confirmations)
5. Clover API token (read customers) and Merchant ID
6. Florida VINE (vinelink.com) registration under bailbondreleasecenter@gmail.com for each watched defendant,
   with VINE emails forwarded to /ingest/vine
7. A sample "[BBRC Release Alerts]" signup email, so the parser can be matched to the real form fields

## Webhook endpoints (each needs ?token=INGEST_TOKEN)
/gbp/pubsub   /gbp/email   /ingest/optin   /ingest/vine   /ingest/client   /allo/inbound

## Guardrails built in
- BailBooks: every outbound call goes through safeFetch, which refuses any bailbooks host. A test scans the source for BailBooks URLs.
- No CAPTCHA bypass: PBSO reports BLOCKED and the system falls back to VINE.
- A release text only fires after the defendant has first been seen IN_CUSTODY.
- Opt-in invites: once per number, only 8am-8pm ET, same text for every star rating, and STOP is honored.
