# Configuration

Copy `.env.example` to `.env` and fill in your values.

## Required variables

| Variable | Description |
|----------|-------------|
| `MAIL_PROVIDER` | `resend`, `brevo`, or `smtp` |
| `MAIL_FROM` | Verified sender address, e.g. `"Company" <noreply@domain.com>` |
| `MAIL_ENGINE_API_KEY` | Bearer token for API authentication |

## Provider-specific

### Resend
- `RESEND_API_KEY` — Your Resend API key

### Brevo
- `BREVO_API_KEY` — Your Brevo API key

### SMTP
- `SMTP_HOST` — SMTP server host
- `SMTP_PORT` — SMTP port (587, 465, 25)
- `SMTP_USER` — SMTP username
- `SMTP_PASSWORD` — SMTP password
- `SMTP_SECURE` — `true` for port 465, `false` for 587

## Optional

| Variable | Default | Description |
|----------|---------|-------------|
| `MAIL_REPLY_TO` | — | Default reply-to address |
| `APP_NAME` | `Mail Engine` | Application name |
| `APP_URL` | — | Your application URL |
| `ADMIN_EMAIL` | — | Admin notification email |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate limit window in ms |
| `RATE_LIMIT_MAX_REQUESTS` | `100` | Max requests per window |
| `PROVIDER_WEBHOOK_SECRET` | — | Webhook signature secret |

## Validation

Configuration is validated on startup. Missing required fields throw a clear error. Sensitive values are redacted in logs and dashboard.
