# Mail Engine

<p align="center">
  <strong>"Your SMTP. Your Emails. One Simple Engine."</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-In%20Development-orange?style=for-the-badge" alt="Status: In Development"/>
</p>

> [!WARNING]
> **Important Notice — Please Read Before Using**
>
> Mail Engine is **currently under active development**. Most of the code is **AI-generated** and may contain loopholes and bugs.
>
> The project is released under the **MIT License** and is free for personal and commercial use. However, it is **not yet production-ready**. Before running or deploying, please:
>
> - Review and modify the code to fit your needs
> - Check for security issues and harden configurations
> - Verify your email delivery setup (SPF, DKIM, DMARC)
> - Test thoroughly in a safe development environment
>
> **We are not responsible for any losses** resulting from the use of this software.
>
> We are actively working to improve the panel, features, and mail facility. **Future updates** will address known limitations.
>
> _Thank you — The Mail Engine Team_

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green?logo=node.js)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Vitest-Testing-yellow?logo=vitest)](https://vitest.dev/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://vercel.com/)
[![Resend](https://img.shields.io/badge/Provider-Resend-blue?logo=resend)](https://resend.com/)
[![Brevo](https://img.shields.io/badge/Provider-Brevo-pink?logo=brevo)](https://brevo.com/)
[![SMTP](https://img.shields.io/badge/Adapter-SMTP-grey?logo=nodemailer)](https://nodemailer.com/)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Provider Setup](#provider-setup)
  - [Resend (Default)](#resend-default)
  - [Brevo](#brevo)
  - [SMTP (Nodemailer)](#smtp-nodemailer)
- [Usage](#usage)
  - [Node.js SDK](#nodejs-sdk)
  - [React + Vite](#react--vite)
  - [Java](#java)
  - [PHP](#php)
  - [HTML Form](#html-form)
- [REST API Reference](#rest-api-reference)
- [Email Templates](#email-templates)
- [Developer Dashboard](#developer-dashboard)
- [Security](#security)
- [Vercel Deployment](#vercel-deployment)
- [Testing](#testing)
- [Known Limitations](#known-limitations)
- [Contributing](#contributing)
- [License](#license)

---

## 📥 Form-to-inbox app (root server)

The root of this repository runs a complete, zero-build app for the most common use case: **website forms that answer themselves**.

- `public/index.html` — marketing site with a working contact / request-demo form
- `public/dashboard.html` — control panel for the entire system
- `server.js` + `src/` — API, SMTP sending, auto-reply rendering, local storage

```bash
npm install
node server.js
# or double-click run.bat on Windows
```

- Website & form: `http://localhost:3000/`
- Dashboard: `http://localhost:3000/dashboard`

**What happens on a form submit:** the owner's inbox gets a notification (with the visitor's address in `Reply-To`), and the visitor instantly receives the branded auto-reply preset for that request type (`contact`, `demo`, `pricing`, `support`).

**The dashboard controls everything:**

| Section | What you can do |
|---------|-----------------|
| Overview | Submission counts, setup checklist, recent activity |
| Sender mailbox | SMTP host/port/user/app password, from name and address, branding, admin email, test connection and test delivery |
| Auto-replies | Master switches, and per-request-type subject, heading, body, button, with a live inbox preview |
| Compose | Send a one-off branded email |
| Activity | Every submission with its auto-reply and admin-alert status |
| Integrate | Endpoint URL plus copy-paste HTML / JavaScript / cURL snippets |
| Access | Rotate the API key, inspect the active environment |

Settings are stored in `data/settings.json` (git-ignored) and mirrored into `.env`, so credentials survive restarts. All sending uses your own mailbox; the public form endpoint never needs a key, and visitor input is HTML-escaped inside the templates.

## 📖 Overview

Mail Engine is a production-ready, open-source transactional email automation toolkit. It lets developers integrate automated, system-generated emails into their applications without repeatedly writing SMTP integration code, email HTML templates, or sending logic.

The software sends emails on behalf of your verified sender address when application events occur:

| Event | Email |
|-------|-------|
| Registration completed | Welcome email |
| OTP requested | OTP verification email |
| Password reset requested | Password reset email |
| Contact form submitted | Thank-you email + admin notification |
| Order completed | Order confirmation email |
| Account verified | Account verification confirmation |

**You own the delivery infrastructure.** Mail Engine never pretends to be an SMTP server and never provides unlimited email delivery. You configure your own provider credentials (Resend, Brevo, or SMTP), and Mail Engine handles the rest.

## ✨ Key Features

- **Three delivery adapters** — Resend API, Brevo API, and generic SMTP via Nodemailer. Pluggable provider interface lets you add more without rewriting the core.
- **10 pre-built responsive templates** — OTP, welcome, password reset, email verification, contact thank-you, contact admin notification, order confirmation, account created, account activity, generic notification. All support company logo, name, brand color, heading, dynamic content, footer, support email, website URL, HTML and plain-text.
- **Handlebars template engine** — automatic HTML escaping of user-provided variables to prevent injection.
- **REST API** — Bearer API key authentication, Zod input validation, rate limiting, structured JSON responses.
- **Vercel serverless compatible** — Node.js runtime functions, no VPS, no persistent filesystem required.
- **Official Node.js SDK** — `@mail-engine/node-sdk` for type-safe integration.
- **Developer dashboard** — React + Vite UI for provider status, templates, testing, API docs, and security guide.
- **Provider webhooks** — delivery, bounce, and complaint event handling with signature verification.
- **Safe logging** — never logs OTPs, passwords, reset tokens, or API keys.
- **18 passing unit tests** — config, template registry, rate limiting, and provider adapters.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Your Application                           │
│  (User registers → triggers event → calls Mail Engine backend)  │
└─────────────────────────────────────────────────────────────────┘
                                 │
                                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Mail Engine API (Vercel)                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │   Auth      │  │  Validation │  │    Rate Limiting      │ │
│  │  (Bearer)   │  │   (Zod)     │  │    (per-IP window)    │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
│                          │                                      │
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                     Mail Engine Core                            │
│  Provider Interface: sendEmail(), verifyConfiguration()          │
│  Template Engine: Handlebars (HTML-safe escaping)                │
└─────────────────────────────────────────────────────────────────┘
                                 │
              ┌──────────────────┼──────────────────┐
              ▼                  ▼                  ▼
      ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
      │   Resend     │  │   Brevo      │  │    SMTP      │
      │    API       │  │    API       │  │ (Nodemailer) │
      └──────────────┘  └──────────────┘  └──────────────┘
                                 │
                                 ▼
                        Your Delivery Provider
                    (Your SMTP / API Account)
```

## Repository Structure

```
mail-engine/
├── apps/
│   ├── api/              # Vercel serverless functions (health, send, test, templates, webhooks, usage)
│   └── dashboard/        # React + Vite developer dashboard
├── packages/
│   ├── core/             # MailEngine class, TemplateRegistry, Zod config validation, provider interface
│   ├── node-sdk/         # Official Node.js client SDK (@mail-engine/node-sdk)
│   ├── provider-resend/  # Resend API adapter
│   ├── provider-brevo/   # Brevo API adapter
│   └── provider-smtp/    # Generic SMTP adapter (Nodemailer)
├── templates/            # 10 Handlebars email templates (HTML + plain-text)
├── examples/
│   ├── nodejs/           # Node.js SDK examples
│   ├── react-vite/       # React + Vite frontend example
│   ├── java/             # Java HttpClient example
│   ├── php/              # PHP cURL example
│   └── html-form/        # HTML contact form example
├── docs/                 # Detailed documentation (9 files)
├── tests/                # Integration tests
├── .env.example          # Environment variable template (do not commit .env)
├── .gitignore
├── package.json          # Root workspace config
├── tsconfig.json
├── vitest.config.ts
├── vercel.json           # Vercel deployment config
├── README.md
├── LICENSE
└── CONTRIBUTING.md
```

## Prerequisites

- Node.js 18 or higher
- npm, pnpm, or yarn
- An email delivery provider account:
  - [Resend](https://resend.com) (recommended — free tier available)
  - [Brevo](https://brevo.com) (formerly Sendinblue)
  - Any SMTP server (Gmail, Outlook, SendGrid, Mailgun, Postmark, etc.)

## 🚀 Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/Nirmal-works01/open-mail.git
cd open-mail
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
MAIL_PROVIDER=resend
RESEND_API_KEY=re_your_resend_api_key
MAIL_FROM="Your Company" <noreply@yourdomain.com>
MAIL_ENGINE_API_KEY=sk_live_your_secure_key_here
APP_NAME=Your Company
APP_URL=https://yourdomain.com
ADMIN_EMAIL=admin@example.com
```

> **Security:** Never commit `.env`. Generate a strong API key with `openssl rand -base64 32`.

### 4. Run locally

```bash
npm run dev
```

- API: `http://localhost:3000`
- Dashboard: `http://localhost:5173` (proxy to API)

### 5. Send your first email

```bash
curl -X POST http://localhost:3000/api/v1/emails/send \
  -H "Authorization: Bearer sk_live_your_secure_key" \
  -H "Content-Type: application/json" \
  -d '{
    "template": "welcome",
    "to": "customer@example.com",
    "variables": {
      "name": "John",
      "company_name": "Acme Inc"
    }
  }'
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

## Environment Configuration

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `MAIL_PROVIDER` | Yes | `resend` \| `brevo` \| `smtp` | `resend` |
| `RESEND_API_KEY` | Yes (if resend) | Resend API key | `re_abc123` |
| `BREVO_API_KEY` | Yes (if brevo) | Brevo API key | `xkeysib-abc123` |
| `SMTP_HOST` | Yes (if smtp) | SMTP host | `smtp.gmail.com` |
| `SMTP_PORT` | Yes (if smtp) | SMTP port | `587` |
| `SMTP_USER` | Yes (if smtp) | SMTP username | `user@gmail.com` |
| `SMTP_PASSWORD` | Yes (if smtp) | SMTP password / app password | `app-password` |
| `SMTP_SECURE` | No | `true` for port 465, `false` for 587 | `false` |
| `MAIL_FROM` | Yes | Verified sender address | `"Co" <noreply@domain.com>` |
| `MAIL_REPLY_TO` | No | Default reply-to address | `support@domain.com` |
| `MAIL_ENGINE_API_KEY` | Yes | Bearer token for API auth | `sk_live_...` |
| `APP_NAME` | No | Application name | `My Company` |
| `APP_URL` | No | Application URL | `https://example.com` |
| `ADMIN_EMAIL` | No | Admin notification email | `admin@example.com` |
| `RATE_LIMIT_WINDOW_MS` | No | Rate limit window (ms) | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | No | Max requests per window | `100` |
| `PROVIDER_WEBHOOK_SECRET` | No | Webhook signature secret | `whsec_...` |
| `AUTO_REPLY_ENABLED` | No | Master switch for auto-replies | `true` |
| `CONTACT_RATE_LIMIT_WINDOW_MS` | No | Public form rate-limit window (ms) | `600000` |
| `CONTACT_RATE_LIMIT_MAX` | No | Max public form submissions per window | `20` |
| `MAIL_ENGINE_DATA_DIR` | No | Where settings/submissions are stored | `./data` |
| `MAIL_ENGINE_ENV_FILE` | No | .env file the dashboard writes to | `./.env` |

Settings saved in the dashboard are written to `data/settings.json` and mirrored into `.env`, so you can configure everything from the UI or by hand.

Only the selected provider's credentials are required. Missing required fields throw a clear error on startup.

## Provider Setup

### Resend (Default)

1. Create a [Resend](https://resend.com) account.
2. Verify your sending domain (SPF/DKIM).
3. Create an API key in the Resend dashboard.
4. Set `MAIL_PROVIDER=resend` and `RESEND_API_KEY` in `.env`.

### Brevo

1. Create a [Brevo](https://brevo.com) account.
2. Generate an API key (SMTP or REST).
3. Set `MAIL_PROVIDER=brevo` and `BREVO_API_KEY` in `.env`.

### SMTP (Nodemailer)

Works with any SMTP server: Gmail, Outlook, SendGrid, Mailgun, Amazon SES, etc.

**Gmail example** (use an App Password, not your regular password):
```env
MAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your@gmail.com
SMTP_PASSWORD=your-app-password
```

## Usage

### Node.js SDK

```bash
npm install @mail-engine/node-sdk
```

```typescript
import { MailEngineSDK } from '@mail-engine/node-sdk';

const mail = new MailEngineSDK();

// Welcome email
await mail.sendTemplated({
  template: 'welcome',
  to: 'customer@example.com',
  variables: {
    name: 'John',
    company_name: 'Acme Inc',
  },
});

// OTP verification email
await mail.sendTemplated({
  template: 'otp',
  to: 'user@example.com',
  variables: {
    name: 'John',
    otp: '123456',
    expiry: '10',
  },
});

// Contact form: thank-you to user + notification to admin
await mail.sendTemplated({
  template: 'thank-you',
  to: 'visitor@example.com',
  variables: { name: 'Visitor' },
});

await mail.sendTemplated({
  template: 'admin-notification',
  to: 'admin@example.com',
  variables: {
    name: 'Visitor',
    email: 'visitor@example.com',
    subject: 'Question about pricing',
    message: 'Hello, I have a question.',
    date: new Date().toLocaleString(),
  },
});

// Check provider health
const health = await mail.health();
```

### React + Vite

**Never put secret keys in `VITE_` environment variables.** Your frontend calls your own backend; your backend calls Mail Engine.

```tsx
// Frontend (React)
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  const formData = new FormData(e.currentTarget);
  const response = await fetch('https://your-backend.com/api/contact', {
    method: 'POST',
    body: JSON.stringify(Object.fromEntries(formData)),
  });
  const result = await response.json();
  alert(result.success ? 'Message sent!' : 'Failed to send.');
};
```

```typescript
// Your backend (calls Mail Engine)
import { MailEngineSDK } from '@mail-engine/node-sdk';
const mail = new MailEngineSDK();

await mail.sendTemplated({
  template: 'thank-you',
  to: formData.email,
  variables: { name: formData.name },
});

await mail.sendTemplated({
  template: 'admin-notification',
  to: 'admin@example.com',
  variables: { name, email, subject, message, date },
});
```

### Java

```java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

String json = "{\"template\":\"welcome\",\"to\":\"customer@example.com\",\"variables\":{\"name\":\"John\",\"company_name\":\"Acme Inc\"}}";

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://your-mail-engine.com/api/v1/emails/send"))
    .header("Authorization", "Bearer sk_live_your_key")
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString(json))
    .build();

HttpResponse<String> response = HttpClient.newHttpClient()
    .send(request, HttpResponse.BodyHandlers.ofString());

System.out.println(response.body());
```

### PHP

```php
<?php
$data = json_encode([
    'template' => 'welcome',
    'to' => 'customer@example.com',
    'variables' => [
        'name' => 'John',
        'company_name' => 'Acme Inc'
    ]
]);

$ch = curl_init('https://your-mail-engine.com/api/v1/emails/send');
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Authorization: Bearer sk_live_your_key',
    'Content-Type: application/json'
]);

$response = curl_exec($ch);
curl_close($ch);
echo $response;
```

### HTML Form

```html
<form action="https://your-backend.com/api/contact" method="POST">
  <input type="text" name="name" placeholder="Name" required>
  <input type="email" name="email" placeholder="Email" required>
  <input type="text" name="subject" placeholder="Subject">
  <textarea name="message" placeholder="Message" required></textarea>
  <button type="submit">Send Message</button>
</form>
```

Your backend receives the submission, then calls Mail Engine to send the thank-you and admin notification emails.

## REST API Reference

All endpoints (except `/api/health`) require `Authorization: Bearer <MAIL_ENGINE_API_KEY>`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check (no auth) |
| `POST` | `/api/v1/emails/send` | Send a templated email |
| `GET` | `/api/v1/templates` | List available templates |
| `POST` | `/api/v1/emails/test` | Send a test email |
| `POST` | `/api/v1/webhooks/provider` | Provider delivery webhook |
| `GET` | `/api/v1/usage` | Usage summary |

### POST /api/v1/emails/send

**Request:**
```json
{
  "template": "welcome",
  "to": "customer@example.com",
  "replyTo": "support@example.com",
  "variables": {
    "name": "John",
    "company_name": "Acme Inc"
  }
}
```

**Response:**
```json
{
  "success": true,
  "status": "accepted",
  "messageId": "r_1234567890",
  "message": "Email accepted by Resend"
}
```

Status values: `accepted`, `delivered`, `bounced`, `complained`, `failed`.  
An email is only marked `accepted` when the provider accepts it — not when it reaches the inbox.

### Rate Limiting

Default: 100 requests per minute per IP. Response headers include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`.

## Email Templates

| Template | Purpose |
|----------|---------|
| `otp` | One-time password verification |
| `welcome` | Welcome new users |
| `password-reset` | Password reset link |
| `email-verification` | Verify email address |
| `thank-you` | Auto-reply to contact form submitter |
| `admin-notification` | Notify admin of new contact submission |
| `order-confirmation` | Confirm customer orders |
| `account-created` | Confirm account creation |
| `account-activity` | Notify of account activity |
| `generic-notification` | Custom notification |

**Common variables:** `company_name`, `support_email`, `app_url`, `logo_url`, `brand_color`, `year`.  
**OTP variables:** `name`, `otp`, `expiry`.  
All user-provided variables are HTML-escaped automatically.

## Developer Dashboard

Two dashboards ship with the project:

**Root app dashboard** — `http://localhost:3000/dashboard` (no build step)

1. **Overview** — submissions today and all time, auto-replies delivered, mailbox status, setup checklist, recent activity
2. **Sender mailbox** — SMTP credentials, from name/address, reply-to, brand colour, logo, admin email, test connection, test email
3. **Auto-replies** — per-request-type presets (subject, heading, intro, body, CTA) with a live email preview
4. **Compose** — send a one-off branded message
5. **Activity** — each submission with auto-reply and admin-alert status
6. **Integrate** — endpoint URL and copy-paste form/JS/cURL snippets
7. **Access** — rotate `MAIL_ENGINE_API_KEY`, inspect the environment summary

The dashboard authenticates with `MAIL_ENGINE_API_KEY` and never returns the SMTP password to the browser.

**React + Vite dashboard** — `apps/dashboard` at `http://localhost:5173` in dev, for the TypeScript provider workspace (`npm run dev`).

## Security

- **API key required** for all send endpoints; never expose `MAIL_ENGINE_API_KEY` in frontend code.
- **`MAIL_FROM` enforced** — visitors cannot choose arbitrary From addresses.
- **Contact forms use `Reply-To`** for the visitor's email, never as `From`.
- **OTPs and reset tokens are never logged.**
- **HTML escaping** on all user-provided template variables.
- **Rate limiting** on all API endpoints.
- **Webhook signature verification** via `PROVIDER_WEBHOOK_SECRET`.
- **SPF/DKIM/DMARC** recommended for your sending domain.

See `docs/security.md` for full details.

## Vercel Deployment

Mail Engine is designed for Vercel serverless functions — no VPS required.

1. Push your code to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add all environment variables from `.env.example` in Vercel project settings.
4. Deploy.

**Important:** Use the Node.js runtime (not Edge) — Nodemailer SMTP does not work on Edge. Every send awaits provider completion before returning the HTTP response.

See `docs/vercel-deployment.md` for detailed instructions.

## Testing

```bash
npm test
```

Test suite covers:
- Environment config validation (`packages/core/tests/config.test.ts`)
- Handlebars template registry and HTML escaping (`packages/core/tests/template-registry.test.ts`)
- Per-IP rate limiting (`apps/api/lib/rate-limit.test.ts`)
- Resend provider adapter (`packages/provider-resend/src/index.test.ts`)
- SMTP provider adapter (`packages/provider-smtp/src/index.test.ts`)

**18 tests passing.**

## Known Limitations

- v1 sends one transactional email per request (no bulk campaigns).
- In-memory rate limiting resets on serverless cold starts (use Redis/Upstash for production).
- No persistent usage analytics (provider logs are authoritative in v1).
- No persistent retry queue (implement with BullMQ + Redis in v2).

## Contributing

See `CONTRIBUTING.md` for guidelines. Pull requests are welcome.

## 📄 License

MIT License — free for personal and commercial use. See `LICENSE`.

---

Made with ❤️ for the open-source community. Your SMTP. Your Emails. One Simple Engine.
