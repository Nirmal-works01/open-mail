# Security

## API Keys

- `MAIL_ENGINE_API_KEY` is required for all API requests
- Never expose this key in frontend code, React, or Vite environment variables
- Your frontend calls your backend; your backend calls Mail Engine
- Generate a strong key: `openssl rand -base64 32`

## Sender Address

- `MAIL_FROM` is the only allowed From address
- Visitors cannot override the From address
- Contact forms use the visitor's email as `Reply-To`, not `From`

## OTP Security

- OTP codes are generated in your application backend (not Mail Engine)
- Store verification state with an expiry
- Enforce request and verification rate limits
- OTPs are never logged by Mail Engine

## Email Deliverability

- Configure SPF, DKIM, and DMARC for your sending domain
- Verify your domain with your email provider
- Monitor bounces and complaints via provider webhooks
- Transactional email only — no bulk marketing

## Logging

- Mail Engine logs email attempts without sensitive data
- OTPs, passwords, tokens, and API keys are redacted
- Provider logs are the authoritative source of delivery records
