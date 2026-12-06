# API Reference

## Authentication

All endpoints (except `/api/health`) require a Bearer token:

```
Authorization: Bearer sk_live_your_key
```

Set `MAIL_ENGINE_API_KEY` in your environment.

## Endpoints

### GET /api/health

Health check. No auth required.

```json
{ "status": "ok", "service": "mail-engine-api", "timestamp": "..." }
```

### POST /api/v1/emails/send

Send a templated email.

**Body:**
```json
{
  "template": "welcome",
  "to": "customer@example.com",
  "replyTo": "support@example.com",
  "variables": { "name": "John", "company_name": "Acme" }
}
```

**Response:**
```json
{
  "success": true,
  "status": "accepted",
  "messageId": "r_123",
  "message": "Email accepted by Resend"
}
```

Status values: `accepted`, `delivered`, `bounced`, `complained`, `failed`.

### GET /api/v1/templates

List available templates.

### POST /api/v1/emails/test

Send a test email to verify configuration.

### POST /api/v1/webhooks/provider

Provider webhook for delivery events. Configure `PROVIDER_WEBHOOK_SECRET` for signature verification.

### GET /api/v1/usage

Usage summary. Note: v1 does not store persistent analytics.

## Rate limiting

Default: 100 requests per minute per IP. Headers:
- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`

## Error responses

```json
{ "error": "Invalid API key" }
{ "error": "Validation failed", "details": [...] }
```
