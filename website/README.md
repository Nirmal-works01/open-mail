# Mail Engine — Website & Documentation

Static marketing site and documentation for **Mail Engine**, an open-source transactional email
toolkit. No frameworks, no build step, no tracking scripts.

> Your SMTP. Your Emails. One Simple Engine.

| | |
|---|---|
| License | MIT |
| Delivery adapters | Resend, Brevo, SMTP (Nodemailer) |
| Templates | 10 responsive HTML + plain-text emails |
| API | Bearer-authenticated REST with Zod validation |
| SDK | `@mail-engine/node-sdk` |
| Runtime | Node.js 18+ |
| Deployment | Vercel serverless functions + static site |
| Tests | 18 passing |
| Repository | [Nirmal-works01/open-mail](https://github.com/Nirmal-works01/open-mail) |

## Contents

```
website/
├── index.html                 # Landing page (SEO meta, JSON-LD, all sections)
├── 404.html                   # Branded not-found page (noindex)
├── docs/
│   ├── index.html             # Documentation overview
│   ├── getting-started.html
│   ├── installation.html
│   ├── configuration.html
│   ├── smtp-setup.html
│   ├── api-reference.html
│   ├── templates.html
│   ├── security.html
│   ├── deployment.html
│   └── troubleshooting.html
├── assets/
│   ├── styles.css             # Design system + fluid responsive layout
│   ├── docs.css               # Documentation layout and prose styles
│   ├── main.js                # Nav, tabs, copy, reveals, scroll spy, stars
│   ├── favicon.svg
│   └── og-image.jpg           # Social share image (1392×752)
├── robots.txt
├── sitemap.xml
└── vercel.json                # Clean URLs, security headers, asset caching
```

All website content lives in this folder — marketing copy, documentation, styles, and scripts.
The only outbound links are to the GitHub repository (source, issues, contributing, license).

## What the site contains

### Landing page (`index.html`)

| Section | Anchor | Contents |
|---------|--------|----------|
| Hero | `#top` | Positioning, deploy/star CTAs, rendered welcome-email preview |
| Providers | — | Resend, Brevo, and SMTP compatibility strip |
| 01 Features | `#features` | Six capability cards |
| 02 How it works | `#how-it-works` | Three-step flow and request-lifecycle diagram |
| Stats | — | Adapters, templates, tests, license |
| 03 Quick start | `#quick-start` | Clone → configure → run → send, env-var table, GitHub repo card |
| 04 Templates | `#templates` | All ten templates with their keys |
| 05 Developer experience | `#api` | cURL / Node / PHP / Java tabs, response, endpoint list |
| 06 Security | `#security` | Hardening checklist |
| 07 Documentation | `#docs` | Links to every guide on this site |
| 08 FAQ | `#faq` | Expandable questions (also emitted as FAQPage JSON-LD) |
| CTA | `#get-started` | Deploy and quick-start actions |

The GitHub card shows the repository, license, test count, and links to README, contributing,
issues, and license. Star count is fetched client-side from the public GitHub API; if the request
fails or is rate-limited, the static fallback text stays.

### Documentation (`docs/`)

Each guide is a standalone page with its own title, meta description, canonical URL, sidebar,
breadcrumbs, previous/next pagination, and footer. Content mirrors the repository's `docs/*.md`
files and is kept in sync manually.

| Page | Covers |
|------|--------|
| `docs/index.html` | Project overview, start-here steps, guide index, workspace layout, v1 limitations |
| `getting-started.html` | Transactional email basics, send flow, first request, expected response |
| `installation.html` | Requirements, clone/install, workspace packages, scripts, health check |
| `configuration.html` | Required and optional environment variables, provider credentials, validation |
| `smtp-setup.html` | Gmail, Outlook, SendGrid, Mailgun, custom SMTP, testing |
| `api-reference.html` | Auth, endpoints, request/response, status values, errors, rate limits, SDK |
| `templates.html` | All ten templates, branding and template variables, custom templates |
| `security.html` | Keys, sender locking, escaping, OTP handling, logging, deliverability, checklist |
| `deployment.html` | Vercel API deployment, runtime constraints, static site deployment, post-deploy checks |
| `troubleshooting.html` | Not sending, SMTP errors, 401, 429, Vercel issues, spam placement |

## How Mail Engine works

```
Your application
      │  POST /api/v1/emails/send  (Bearer key)
      ▼
Mail Engine API (Vercel)
      │  auth → Zod validation → per-IP rate limit
      ▼
Core engine + template registry (Handlebars, HTML-escaped)
      ▼
Provider adapter  →  Resend / Brevo / SMTP  →  your provider account
      ▼
Real status + messageId returned to your app
```

Mail Engine is **not** an email provider. It never claims unlimited sending and never fakes a
successful response. You connect your own provider account, and Mail Engine handles templates,
validation, authentication, and the delivery call.

## Quick start

```bash
git clone https://github.com/Nirmal-works01/open-mail.git
cd open-mail
npm install
cp .env.example .env   # add provider credentials
npm run dev
```

- API: `http://localhost:3000`
- Dashboard: `http://localhost:5173`

```bash
curl -X POST http://localhost:3000/api/v1/emails/send \
  -H "Authorization: Bearer sk_live_your_key" \
  -H "Content-Type: application/json" \
  -d '{"template":"welcome","to":"you@example.com","variables":{"name":"John"}}'
```

Expected response:

```json
{
  "success": true,
  "status": "accepted",
  "messageId": "r_1234567890",
  "message": "Email accepted by Resend"
}
```

`accepted` means the provider accepted the message — not that it reached the inbox. Delivery,
bounce, and complaint events arrive through webhooks.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `MAIL_PROVIDER` | Yes | `resend`, `brevo`, or `smtp` |
| `MAIL_FROM` | Yes | Verified sender, e.g. `"Co" <noreply@domain.com>` |
| `MAIL_ENGINE_API_KEY` | Yes | Bearer token for the API |
| `RESEND_API_KEY` | If Resend | Resend API key |
| `BREVO_API_KEY` | If Brevo | Brevo API key |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASSWORD` | If SMTP | SMTP connection details |
| `SMTP_SECURE` | No | `true` for 465, `false` for 587 |
| `MAIL_REPLY_TO` | No | Default reply-to address |
| `APP_NAME` | No | Application name used in templates |
| `APP_URL` | No | Application URL |
| `ADMIN_EMAIL` | No | Admin notification recipient |
| `RATE_LIMIT_WINDOW_MS` | No | Rate limit window, default `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | No | Requests per window, default `100` |
| `PROVIDER_WEBHOOK_SECRET` | No | Webhook signature secret |

Only the selected provider's credentials are required. Configuration is validated on startup.

## REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check (no auth) |
| `POST` | `/api/v1/emails/send` | Send a templated email |
| `GET` | `/api/v1/templates` | List available templates |
| `POST` | `/api/v1/emails/test` | Send a test email |
| `POST` | `/api/v1/webhooks/provider` | Provider delivery webhook |
| `GET` | `/api/v1/usage` | Usage summary |

Status values: `accepted`, `delivered`, `bounced`, `complained`, `failed`.

## Templates

| Key | Purpose |
|-----|---------|
| `otp` | One-time password verification |
| `welcome` | Welcome a new user |
| `password-reset` | Password reset link |
| `email-verification` | Verify an email address |
| `contact-thank-you` | Auto-reply to a contact form |
| `contact-admin-notification` | Notify your team of a submission |
| `order-confirmation` | Order receipt |
| `account-created` | Confirm account creation |
| `account-activity` | Sign-in or account change alert |
| `generic-notification` | Flexible notification |

Shared variables: `company_name`, `support_email`, `app_url`, `logo_url`, `brand_color`, `year`.
All user-provided values are HTML-escaped.

## Security highlights

- Bearer key required on every send endpoint, compared in constant time.
- From address locked to the verified `MAIL_FROM`; `Reply-To` carries the visitor's address.
- All template variables HTML-escaped.
- Per-IP rate limiting with `X-RateLimit-*` headers.
- OTPs, reset tokens, passwords, and API keys are never logged.
- Webhook signatures verified with `PROVIDER_WEBHOOK_SECRET`.
- In-memory rate limits reset on cold starts — use Redis/Upstash in production.

## Deploy on Vercel

The repository root deploys the API, so deploy this website as a **separate Vercel project**:

1. **Add New → Project** and import the repository.
2. Set **Root Directory** to `website`.
3. Framework preset: **Other**. Leave build command and output directory empty.
4. Deploy, then attach your domain.

`website/vercel.json` applies automatically and enables clean URLs, security headers, and
one-hour asset caching.

For the API project, import the repository at the root, add every environment variable from
`.env.example`, and deploy with the Node.js runtime (not Edge — Nodemailer does not run there).

## Set the production domain

The placeholder `https://mail-engine.vercel.app` appears in:

- `index.html` — canonical, `og:url`, `og:image`, `twitter:image`, JSON-LD `url` fields
- `docs/*.html` — canonical link in each guide
- `robots.txt` — `Sitemap:` line
- `sitemap.xml` — every `<loc>` value

Replace the host everywhere, then redeploy. `404.html` has no absolute URLs.

## Local preview

```bash
npx serve website
```

or:

```bash
cd website && python -m http.server 8080
```

With `cleanUrls` enabled on Vercel, `/docs/getting-started.html` redirects to
`/docs/getting-started`. A plain static server serves the `.html` paths directly, which is why
in-page links include the extension.

## SEO and metadata

- Unique title and meta description on every page; canonical URL per page.
- Open Graph and Twitter Card tags with image dimensions and alt text.
- Structured data: `SoftwareApplication`, `WebSite`, `HowTo`, and `FAQPage` on the landing page.
- `robots.txt` and a sitemap covering all documentation pages.
- Semantic landmarks, one `h1` per page, ordered headings, descriptive link text.
- Mobile viewport with `viewport-fit=cover`, theme color, favicon.

Validate after deploying with the [Rich Results Test](https://search.google.com/test/rich-results),
[PageSpeed Insights](https://pagespeed.web.dev/), and the
[Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/).

## Responsive and accessible

Breakpoints at `1080`, `980`, `760`, `620`, and `420px`, plus landscape-phone and print modes.
Layout is fluid between breakpoints; there are no fixed wide widths.

- Navigation collapses to a scrollable mobile menu that locks body scroll.
- Long code blocks and tables scroll horizontally instead of breaking the layout.
- Touch targets are at least ~44px; focus styles are always visible.
- A skip link, keyboard-operable tabs, ARIA states, and reduced-motion support are included.

## Limitations

- The canonical domain is a placeholder until you set your own.
- Documentation pages are hand-maintained copies of `docs/*.md`; update both when behavior changes.
- The GitHub star count depends on the public API and may be absent when rate-limited.
- v1 of Mail Engine sends one email per request and has no persistent analytics or retry queue.

## Contributing

See the repository's [CONTRIBUTING.md](https://github.com/Nirmal-works01/open-mail/blob/main/CONTRIBUTING.md).
Issues and pull requests are welcome.

## License

MIT — free for personal and commercial use.
