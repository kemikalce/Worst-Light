# Worst Light — Web MVP

A Next.js rewrite of the `worst_light.py` prototype: paste text, six adversarial
"personas" analyze it, you get a risk score and specific findings. This version
adds accounts, a 3-analysis free trial, and a Paystack monthly subscription, and
is built to deploy on Vercel with a managed Postgres database such as Neon.

## What's included

- **Next.js 14 (App Router, TypeScript)** — single codebase, frontend + API routes
- **Auth** — email/password via NextAuth (Credentials provider + Prisma adapter)
- **Database** — Prisma + Postgres: users, sessions, subscriptions, analysis history
- **Billing** — Paystack checkout + customer portal support + webhook sync
- **Trial gating** — 3 free analyses per account, enforced server-side in `/api/analyze`
- **Core engine** — the six personas and risk-scoring logic ported from the Python
  prototype into `src/lib/personas.ts` and `src/lib/analyze.ts`
- **Abuse protection**:
  - Email verification (Resend) — free-trial credits only activate once an account's
    email is confirmed; paying subscribers are exempt once they complete Paystack checkout
  - IP rate limiting (Upstash Redis) on account creation, login, and analysis requests —
    independent of the per-account trial cap, so it also throttles one operator spinning
    up many accounts on the same connection
  - Both degrade gracefully to a no-op if their env vars aren't set, so the app still
    runs locally without extra accounts — just don't ship to prod without them configured

## What's intentionally left out of this MVP

To keep this shippable, a few features from the Python prototype aren't wired up yet:
- PDF export (report + rewritten-text export) — the Python version used `fpdf`;
  a Node equivalent (e.g. `@react-pdf/renderer`) can be added to a new API route
- Document upload (.docx/.pdf) parsing
- Multi-provider picker in the UI (the web version pins one LLM provider server-side,
  since letting end users bring their own API key doesn't make sense once you're
  charging for the product)
- Rate limiting beyond the trial cap (add Upstash Redis + `@upstash/ratelimit` before
  launch if you expect abuse)

## Local setup

```bash
npm install
cp .env.example .env       # fill in real values, see below
npx prisma migrate dev --name init
npm run dev
```

### 1. Database
Create a free Postgres database on [Neon](https://neon.tech) (recommended) or
[Supabase](https://supabase.com), and put the connection string in `DATABASE_URL`.

### 2. Auth
Generate a secret: `openssl rand -base64 32` → `NEXTAUTH_SECRET`.

### 3. LLM provider
Pick any OpenAI-compatible provider (OpenAI, Groq, Together, Fireworks, OpenRouter).
Put the key in `LLM_API_KEY`, and the base URL / model in `LLM_BASE_URL` / `LLM_MODEL`.
This key stays server-side — it's never sent to the browser.

### 4. Abuse protection (recommended before real launch)
- **Resend**: create a free account at [resend.com](https://resend.com), verify a
  sending domain (or use their shared test domain for dev), and put the API key in
  `RESEND_API_KEY`. Without it, verification links just print to the server console —
  fine for local testing, not for production.
- **Upstash**: create a free Redis database at [upstash.com](https://upstash.com), copy
  the REST URL and token into `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`.
  Without these, rate limiting silently no-ops.

### 5. Paystack
1. Create a monthly plan in your Paystack dashboard and copy the plan code if you use
   plan-based subscriptions.
2. Copy your secret key into `PAYSTACK_SECRET_KEY`.
3. For local testing, set your webhook endpoint in Paystack to point at
   `http://localhost:3000/api/paystack/webhook` and make sure your merchant account
   supports the currency you intend to charge.

## Deploying to Vercel

1. Push this repo to GitHub, import it into Vercel.
2. Add all the env vars from your local `.env` in Vercel's project settings,
   including your live Paystack keys, Resend API key, Upstash Redis credentials,
   and your Neon/Postgres `DATABASE_URL`. Set `NEXTAUTH_URL` / `NEXT_PUBLIC_APP_URL`
   to your production domain.
3. In Paystack's dashboard, add a webhook endpoint pointing at
   `https://yourdomain.com/api/paystack/webhook`.
4. Run `npx prisma migrate deploy` against your production database
   (via Vercel's build step or a one-off local run pointed at the prod `DATABASE_URL`).

## How the trial + billing gate works

- Every new user gets `freeAnalysesUsed = 0` / `freeAnalysesCap = 3`.
- `/api/analyze` checks `planStatus` (from Paystack webhooks) OR remaining trial count
  before running an analysis, and increments `freeAnalysesUsed` only for
  non-subscribers.
- The Paystack webhook (`/api/paystack/webhook`) is the single source of truth for
  subscription state — never trust the client for this.

## What the abuse protection does and doesn't cover

This raises the bar meaningfully for an MVP but isn't bulletproof:
- A determined abuser with many IPs and disposable inboxes can still get around it.
  If that becomes a real problem, add device fingerprinting, phone verification for
  trial signup, or CAPTCHA (e.g. Cloudflare Turnstile) on the signup form.
- The rate limit numbers in `src/lib/ratelimit.ts` (5 signups/IP/day, 30 analyses/IP/hour,
  20 logins/IP/10min) are reasonable starting points — tune them once you see real traffic.

## Suggested next features

- PDF export of reports (add `@react-pdf/renderer`, mirror `export_report_to_pdf_bytes`)
- Team/workspace accounts (multiple seats per subscription)
- Usage-based pricing tier (pay-per-analysis credits) alongside the flat monthly plan
- Slack/email notifications when a high-risk analysis is run
- Admin view of aggregate usage and MRR
