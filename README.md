# Wisteria (working name)

A calm, multi-tenant recruitment platform for businesses and agencies: from vacancy to hire to onboarding, with AI that shows its evidence and people who make the decisions.

**Status:** in development (project scaffold).

## Documents

| Document | What it covers |
|---|---|
| [Product direction](docs/PRODUCT.md) | Vision, differentiators, MVP scope, open questions |
| [Design system](docs/design/DESIGN.md) | Colour, type, shape and tone |
| [Design preview](docs/design/preview.html) | Open in a browser to see the look |
| [Original requirements](docs/requirements/AIRECRUIT.md) | The full brief ([.docx](docs/requirements/AIRECRUIT.docx)) |

## Run it locally

Needs Node 22+, pnpm 11 and Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
pnpm services:up   # PostgreSQL on 5433, Redis on 6380 (Redis is not used yet)
pnpm db:migrate    # create the database tables
pnpm dev           # web http://localhost:3100, api http://localhost:4100/health
```

While developing, emails (verification links, password resets and messages to candidates) are printed in the `pnpm dev` terminal.

### Sending real email

Any provider with SMTP works, such as Amazon SES, Postmark or Resend. Verify your sending domain with
them (they will give you the SPF and DKIM records), then add to `apps/api/.env`:

```
SMTP_URL=smtp://username:password@smtp.example.com:587
MAIL_FROM=hello@yourdomain.com
```

Percent-encode special characters in the username or password (`@` is `%40`). Check the settings with
`pnpm mail:test you@example.com`. The API will not start in production without both.

`pnpm test` needs the database running; it uses a separate `wisteria_test` database.

## Before deploying

Fill in your company details in `content/legal.ts`, have a lawyer review the privacy policy and terms,
then set `reviewed` to `true`.

Plan limits (active jobs, team members, the 14-day trial) are enforced, but nothing is charged yet. When a
company pays you, move them to their plan with `pnpm plan:set <company-slug> <plan>`. The limits are in
`apps/api/src/modules/plans/plans.ts`; a test fails if the pricing page says something different.

The web app forwards `/api` to the API but does not pass on the visitor's address. In production, route
`/api` to the API at your load balancer or reverse proxy, have it set `X-Forwarded-For`, and set
`TRUST_PROXY` to the number of proxies. Otherwise sign-up and sign-in limits are shared by all visitors.

Set `APP_SECRET` (API) to at least 32 random characters, for example from `openssl rand -hex 32`.
It signs the candidate tracker links, so changing it later breaks links already sent.

Also set `SITE_URL` (web) to your public address, set `SMTP_URL` and `MAIL_FROM` (see above), and back up
uploaded CVs (`UPLOAD_DIR`, by default `apps/api/uploads`). They are stored on local disk and are not
virus scanned, so move to cloud storage with scanning before running more than one server.

## Layout

| Path | Contents |
|---|---|
| `apps/web` | Next.js front end |
| `apps/api` | Express API |
| `docs` | Product, design and requirements |

## Make it your own

All paths are inside `apps/web/src`.

| To change | Edit |
|---|---|
| Product name and tagline | `lib/brand.ts` |
| Landing page text and sample data | `content/landing.ts` |
| Section order, hidden sections, header links | `content/site.ts` |
| Prices, plans, currencies, sign-up links | `lib/pricing.ts` |
| Colours | `app/globals.css` |
| Candidate email templates, reply promise choices | `content/care.ts` |
| Fair Review wording | `content/candidates.ts` |
| Interview choices and scorecard scale | `content/interviews.ts` |
| Privacy policy and terms (a draft: fill in and have reviewed) | `content/legal.ts` |
| Colour swatches companies can pick | `content/branding.ts` |
| Offer statuses and default time to answer | `content/offers.ts` |
| Words on the candidate tracker | `content/tracker.ts` |
| Words and time periods on the Insights page | `content/insights.ts` |

## Stack

Next.js, React, TypeScript, Tailwind CSS · Node.js, Express · PostgreSQL, Redis, BullMQ · Docker, GitHub Actions
