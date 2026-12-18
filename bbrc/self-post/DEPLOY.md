# Self-post walkthrough — deploy steps

Do not run these commands until Carlos wants the feature on a Cloudflare account.
This repository change does not deploy anything. The Pages site keeps serving
the current defendant application at `/defendant`. The new flow stays off until
`SELF_POST_ENABLED` is set to `1`.

The walkthrough is a sibling of `/defendant`, not a replacement. `/defendant`
is the full Sun Surety application. `/self-post` is the self-surrender file
(photos, payment, jail time). It is `noindex`. The public explainer is
`/self-surrender-palm-beach-county`.

## What you are creating

- D1 database `bbrc-self-post` (private)
- R2 bucket `bbrc-self-post-files` (private, no public r2.dev URL)
- The same two bindings on the existing Pages project: `SELF_POST_DB` and `SELF_POST_FILES`
- An optional cron Worker `bbrc-self-post` for day-before reminders, warrant timeouts, retention, and the Gmail poll

Pages serves the form. The Worker only runs the hourly cron. Both must share the same D1 database and R2 bucket.

## 1. Database and files

From `bbrc/self-post/` after `npx wrangler login`:

```bash
npx wrangler d1 create bbrc-self-post
```

Copy the database id into `database_id` in `wrangler.toml`.

```bash
npx wrangler d1 execute bbrc-self-post --remote --file=schema.sql
npx wrangler r2 bucket create bbrc-self-post-files
```

In the R2 dashboard, leave public access off. Do not add a custom domain to the bucket. Downloads go through `/api/self-post/file` with a signed token.

On the Pages project (the one that already publishes `bbrc/`), add:

| Binding name | Type | Target |
| --- | --- | --- |
| `SELF_POST_DB` | D1 | `bbrc-self-post` |
| `SELF_POST_FILES` | R2 | `bbrc-self-post-files` |

Copy the `[vars]` block from `wrangler.toml` onto that Pages project as plain variables. Leave the three switches at `0`.

## 2. Cron worker (reminders)

Still from `bbrc/self-post/`, only after the database id is filled in:

```bash
npx wrangler secret put ALLO_API_KEY
npx wrangler secret put GMAIL_CLIENT_ID
npx wrangler secret put GMAIL_CLIENT_SECRET
npx wrangler secret put GMAIL_REFRESH_TOKEN
npx wrangler secret put INGEST_TOKEN
npx wrangler secret put SELF_POST_SIGNING_SECRET
npx wrangler secret put CLOVER_API_TOKEN
npx wrangler secret put CLOVER_MERCHANT_ID
npx wrangler secret put CLOVER_WEBHOOK_SECRET
npx wrangler secret put LOUIS_PHONE
npx wrangler secret put LOUIS_EMAIL
npx wrangler secret put MAURICE_PHONE
npx wrangler secret put MAURICE_EMAIL
npx wrangler secret put CARLOS_CELL
npx wrangler secret put CARLOS_EMAIL
npx wrangler secret put JAIL_MAPS_URL
npx wrangler secret put JAIL_PHOTO_URL
npx wrangler deploy
```

Put the same secrets on the Pages project (`npx wrangler pages secret put NAME --project-name <pages-project>`). A secret set only on the Worker will not be visible to the form.

`CLOVER_ENV` stays `sandbox` until a sandbox charge has been reviewed. Production checkout uses `https://www.clover.com`. Sandbox uses `https://sandbox.dev.clover.com`.

## 3. Clover, Zelle, Allo

Clover webhook URL (Pages):

```text
https://www.24hourbailbondsnearme.com/api/self-post/hooks/clover
```

Header `X-Clover-Auth` must equal `CLOVER_WEBHOOK_SECRET`. The setup handshake logs the verification code in `outbound_log` and emails it only when live email is allowed.

Zelle uses the same ingest shape as `bbrc-release-alerts` `/ingest/vine`:

```text
POST https://www.24hourbailbondsnearme.com/api/self-post/ingest/zelle?token=INGEST_TOKEN
{ "from": "...", "subject": "...", "text": "...", "gmailId": "optional" }
```

The receiving account is Chase, not PNC: `ZELLE_RECIPIENT` `5615318622` (shown as 561-531-8622), `ZELLE_NAME` `BBRC (Bail Bond Release Center)`, `ZELLE_BANK` `Chase`. Those are plain vars, already in `wrangler.toml`, and the form shows them on the Zelle instructions. `ZELLE_BANK=PNC` switches the watcher back to the PNC parser. The default watcher reads Chase alerts, for example from `no.reply.alerts@chase.com`, with subjects like "You received money with Zelle" or "Jane Defendant sent you $200.00".

Chase Zelle email alerts must be turned on and delivered to, or forwarded to, bailbondreleasecenter@gmail.com. Until that mail reaches the inbox, a real payment will not match. Point that forwarder at the ingest URL above. The hourly cron also polls Gmail for `newer_than:2d zelle "sent you"` once the Gmail secrets exist and the feature flag is on. A match texts the defendant "payment received" and emails/texts Carlos an approve link. Booking stays locked until he approves.

Allo inbound (one message, one sender):

```text
POST https://www.24hourbailbondsnearme.com/api/self-post/allo/inbound?token=INGEST_TOKEN
{ "from": "+1...", "text": "1" }
```

Allo cannot group-text. The code sends Carlos and the assigned agent as two separate messages.

## 4. Agent roster

The roster is Louis, Maurice, Silvia, and Marisa. Those spellings are exact. An agent is offered for booking only when they have a phone and at least one confirmed time. Louis is the only one who qualifies today.

Louis is fixed: Monday–Saturday, 1:30, 2:00, and 2:30 PM Eastern, inside a window that ends at 2:45. His phone is `+17864126047` (displayed as 786-412-6047). His email is not on file. Do not insert Louis rows.

Maurice, Silvia, and Marisa have phones or not as listed below, and no times yet. Set `MAURICE_TIMES`, `SILVIA_TIMES`, or `MARISA_TIMES` like `1-6@13:30,14:00` (weekday 1–6, Monday–Saturday, then clock times). A confirmed D1 row does the same job. Example, after Maurice's real times are known:

```bash
curl -X POST "https://www.24hourbailbondsnearme.com/api/self-post/roster?token=INGEST_TOKEN" \
  -H "content-type: application/json" \
  -d '{"agentId":"maurice","weekday":1,"startMinute":900,"confirmed":true}'
```

`weekday` is 0–6 (Sunday–Saturday). `startMinute` is minutes from midnight Eastern. `confirmed:false` stores a draft and does not offer it.

## 5. Turning it on

1. Deploy the Pages project with the flag still `0`. `GET /api/self-post` returns `{"enabled":false}`. `/self-post` tells people to call.
2. Set `SELF_POST_ENABLED=1` and leave `SELF_POST_LIVE=0` and `SELF_POST_CARLOS_APPROVED=0`. Walk the form. Outbound rows land in `outbound_log` with status `suppressed`. No Allo, Gmail, or Clover call is made.
3. When Carlos approves a live test, set `SELF_POST_LIVE=1` and `SELF_POST_CARLOS_APPROVED=1`. Card charges still hit sandbox until `CLOVER_ENV=production`.
4. Set `CLOVER_ENV=production` only after that test.

Local preview (flag on, live off, memory only):

```bash
npm run preview --prefix bbrc/self-post
```

Open `http://127.0.0.1:8787/self-post`. The preview ingest token is `preview-ingest-token`.

## Co-signer when the warrant is six months old

The warrant issue date can be entered by the agent or the defendant. It is a real date and cannot be in the future. Age is calendar months in America/New_York: a warrant is six months or older when its date is on or before today minus six calendar months. August 31 rolls back to February 28, or February 29 in a leap year.

Under six months, nothing extra is required. At six months or older, payment and booking stay locked until a co-signer gives their name, mobile, email, relationship, typed signature, and attestation. The record stores that signature with a timestamp. Carlos and the assigned agent see `CO-SIGNER REQUIRED (warrant 6+ months)` on their texts, and the email packet includes the co-signer. The full paperwork is still `/indemnitor`.

If nobody knows the warrant date, the file is not blocked. The record is flagged `warrant date unknown, check co-signer rule`.

## 6. Retention

`SELF_POST_RETENTION_DAYS` defaults to 365 and will not go below 30. The cron deletes the D1 row and the R2 objects together. A booking dated today or later is kept. This is the control for Florida statute 501.171 personal information. There is no public bucket.

## Provided

| Name | Value |
| --- | --- |
| Zelle account | PROVIDED. Chase, `5615318622`, displayed as 561-531-8622, name `BBRC (Bail Bond Release Center)`. Not a secret. |
| Louis's phone | PROVIDED. `+17864126047`, displayed as 786-412-6047. Email is still pending. |
| Silvia's phone | PROVIDED. `+15613072578`, displayed as 561-307-2578. Email and `SILVIA_TIMES` are still pending. |
| Marisa's phone | PROVIDED. `+15614461272`, displayed as 561-446-1272. Email and `MARISA_TIMES` are still pending. |

## Still outstanding

- Chase Zelle email alerts routed to the BBRC Gmail (`bailbondreleasecenter@gmail.com`). Turn the alerts on in Chase and deliver or forward them to that inbox.
- `ALLO_API_KEY`, Clover token and webhook secret, Gmail OAuth, `INGEST_TOKEN`, `SELF_POST_SIGNING_SECRET`
- `LOUIS_EMAIL`, `SILVIA_EMAIL`, `MARISA_EMAIL`
- `MAURICE_PHONE`, `MAURICE_EMAIL`, and confirmed times: `MAURICE_TIMES`, `SILVIA_TIMES`, `MARISA_TIMES`
- `JAIL_MAPS_URL` and `JAIL_PHOTO_URL`
- D1 database id and the private R2 bucket
- Leave `SELF_POST_ENABLED`, `SELF_POST_LIVE`, and `SELF_POST_CARLOS_APPROVED` at `0` until Carlos approves a test

## Secrets and config Carlos must supply

| Name | Required for | Value |
| --- | --- | --- |
| `SELF_POST_ENABLED` | Showing the form | Leave `0` until step 5 |
| `SELF_POST_LIVE` | Any real send or charge | Leave `0` |
| `SELF_POST_CARLOS_APPROVED` | Any real send or charge | Leave `0` until Carlos approves a test |
| `ALLO_API_KEY` | SMS | Allo key with SMS send, line +1 561-878-0233 |
| `CLOVER_MERCHANT_ID` | Card checkout | `GDWX297JQTBF1` |
| `CLOVER_API_TOKEN` | Card checkout | Clover API token. Not in git |
| `CLOVER_WEBHOOK_SECRET` | Payment webhook | Choose a long random string |
| `CLOVER_ENV` | Which Clover host | `sandbox`, then `production` |
| `GMAIL_CLIENT_ID` | Packet email and Zelle poll | Same OAuth client as release-alerts |
| `GMAIL_CLIENT_SECRET` | Packet email and Zelle poll | Same |
| `GMAIL_REFRESH_TOKEN` | Packet email and Zelle poll | `bailbondreleasecenter@gmail.com` |
| `INGEST_TOKEN` | Zelle ingest, Allo inbound, roster | Long random string |
| `SELF_POST_SIGNING_SECRET` | Private file links | Long random string |
| `ZELLE_RECIPIENT` | Where the defendant sends Zelle | PROVIDED. `5615318622` (display 561-531-8622). Plain var, not a secret |
| `ZELLE_NAME` | Name on the Zelle instructions | PROVIDED. `BBRC (Bail Bond Release Center)` |
| `ZELLE_BANK` | Which alert parser runs | PROVIDED. `Chase`. Set `PNC` only if the account moves |
| `LOUIS_PHONE` | Texts to Louis | PROVIDED. `+17864126047` (display 786-412-6047) |
| `LOUIS_EMAIL` | Packet email to Louis | Not provided |
| `MAURICE_PHONE` | Texts to Maurice | Not provided. Spelling is Maurice |
| `MAURICE_EMAIL` | Packet email to Maurice | Not provided |
| `MAURICE_TIMES` | When Maurice can be booked | Not provided. No phone and no times, so he is not offered |
| `SILVIA_PHONE` | Texts to Silvia | PROVIDED. `+15613072578` (display 561-307-2578). Spelling is Silvia |
| `SILVIA_EMAIL` | Packet email to Silvia | Not provided |
| `SILVIA_TIMES` | When Silvia can be booked | Not provided. She has a phone and no times, so she is not offered |
| `MARISA_PHONE` | Texts to Marisa | PROVIDED. `+15614461272` (display 561-446-1272) |
| `MARISA_EMAIL` | Packet email to Marisa | Not provided |
| `MARISA_TIMES` | When Marisa can be booked | Not provided. She has a phone and no times, so she is not offered |
| `CARLOS_CELL` | Texts to Carlos | Defaults to the cell already in release-alerts, `+15615318622`, if unset |
| `CARLOS_EMAIL` | Packet and Zelle approval | Defaults to `bailbondreleasecenter@gmail.com` |
| `JAIL_MAPS_URL` | Map pin in the confirmation text | Google Maps URL of the release door |
| `JAIL_PHOTO_URL` | Door photo in the same text | Shared photo link |
| `PUBLIC_ORIGIN` | Links inside texts | `https://www.24hourbailbondsnearme.com` |
| `WARRANT_WAIT_MINUTES` | How long the defendant waits | Default 10 |
| `SELF_POST_RETENTION_DAYS` | PII retention | Default 365, minimum 30 |
| `ON_DUTY_AGENT_ID` | Who gets the warrant text | Optional. Otherwise Louis during 1:30–2:45 PM ET on Monday–Saturday, else Carlos |
| D1 database id | Both Pages and the Worker | From `wrangler d1 create` |
| R2 bucket | Uploads | Private `bbrc-self-post-files` |

eCaseView is not scraped. The agent gets a link to `https://appsgp.mypalmbeachclerk.com/eCaseView/Search` and types the case number, charge, and bond. Nothing in this flow fetches the Clerk.

## Tests

```bash
npm test --prefix bbrc/self-post
```
