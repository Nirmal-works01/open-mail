# Vercel Deployment

Mail Engine is designed to run on Vercel serverless functions — no VPS required.

## Steps

1. Push your code to GitHub
2. Log in to [Vercel](https://vercel.com)
3. Click "Add New Project" and import your repository
4. Configure environment variables in Vercel project settings
5. Deploy

## Environment variables in Vercel

Add all variables from `.env.example` in your Vercel project settings:
- `MAIL_PROVIDER`
- `RESEND_API_KEY` / `BREVO_API_KEY` / SMTP credentials
- `MAIL_FROM`
- `MAIL_ENGINE_API_KEY`
- `APP_NAME`, `APP_URL`, `ADMIN_EMAIL`

## Important notes

- **Node.js runtime only** — Nodemailer (SMTP) does not work on Edge Runtime
- **Await provider responses** — every send waits for the provider before returning
- **No persistent filesystem** — logs are ephemeral; use your provider's dashboard for delivery records
- **No in-memory durability** — rate limits and retry queues reset on cold starts

## vercel.json

The root `vercel.json` routes `/api/*` to the serverless functions in `apps/api/`.
