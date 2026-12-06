# Installation

```bash
# Clone
git clone https://github.com/your-username/mail-engine.git
cd mail-engine

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your credentials
# Then start the development server
npm run dev
```

## Requirements

- Node.js >= 18
- npm, pnpm, or yarn
- An email delivery provider account

## Workspace structure

This is an npm workspace monorepo:

| Package | Purpose |
|---------|---------|
| `@mail-engine/core` | Core engine, interfaces, config, templates |
| `@mail-engine/provider-resend` | Resend API adapter |
| `@mail-engine/provider-brevo` | Brevo API adapter |
| `@mail-engine/provider-smtp` | SMTP adapter (Nodemailer) |
| `@mail-engine/node-sdk` | Official Node.js client |
| `apps/api` | Vercel serverless API |
| `apps/dashboard` | React dashboard |
