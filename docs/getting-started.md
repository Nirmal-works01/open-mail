# Getting Started

Mail Engine lets you send transactional emails through your own delivery provider without writing SMTP integration code from scratch.

## What is a transactional email?

Transactional emails are triggered by user actions:
- Welcome email after registration
- OTP verification code
- Password reset link
- Order confirmation
- Contact form auto-reply

These are different from marketing emails (newsletters, promotions). Mail Engine is designed for transactional email only.

## Your first email

1. Choose a provider (Resend recommended)
2. Configure your `.env`
3. Run `npm run dev`
4. Call `POST /api/v1/emails/send` with your API key

```bash
curl -X POST http://localhost:3000/api/v1/emails/send \
  -H "Authorization: Bearer sk_live_your_key" \
  -H "Content-Type: application/json" \
  -d '{"template":"welcome","to":"user@example.com","variables":{"name":"John"}}'
```

## Next steps

- Read `docs/configuration.md` for environment setup
- Read `docs/vercel-deployment.md` for production deployment
- Read `docs/api-reference.md` for full API documentation
