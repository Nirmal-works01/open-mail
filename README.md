# Mail Engine

**"Your SMTP. Your Emails. One Simple Engine."**

Mail Engine is an open-source transactional email automation toolkit that lets developers integrate automated, system-generated emails into their applications without repeatedly writing SMTP integration code, email HTML templates, or sending logic.

Send welcome emails, OTP verification codes, password reset links, contact form confirmations, order confirmations, and more — through your own email delivery provider (Resend, Brevo, or any SMTP server).

## Features

- **Three delivery adapters**: Resend API, Brevo API, and generic SMTP (Nodemailer)
- **10 pre-built responsive email templates**: OTP, welcome, password reset, email verification, contact thank-you, contact admin notification, order confirmation, account created, account activity, generic notification
- **Handlebars template engine** with HTML escaping for security
- **REST API** with Bearer API key authentication
- **Zod input validation** and rate limiting
- **Vercel serverless compatible** — no VPS required
- **Official Node.js SDK** (`@mail-engine/node-sdk`)
- **Developer dashboard** (React + Vite)
- **Provider webhooks** for delivery/bounce/complaint events
- **Safe logging** — never logs OTPs, passwords, or API keys

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Your Application                         │
│  (User registers → triggers email → calls Mail Engine)      │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Mail Engine API                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │  Auth       │  │  Validation │  │  Template Engine    │ │
│  │  (Bearer)   │  │  (Zod)      │  │  (Handlebars)       │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
│                          │                                  │
│                          ▼                                  │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              Mail Engine Core                       │   │
│  │  Provider Interface: sendEmail, verifyConfig        │   │
│  └─────────────────────────────────────────────────────┘   │
│                          │                                  │
└──────────────────────────┼──────────────────────────────────┘
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
     ┌───────────────┐           ┌───────────────┐
     │   Resend      │           │    SMTP       │
     │   Brevo       │           │  (Nodemailer) │
     └───────────────┘           └───────────────┘
                           │
                           ▼
                    Your Email Provider
                    (Your SMTP / API)
```

## Prerequisites

- Node.js 18 or higher
- npm or pnpm
- An email delivery provider account:
  - [Resend](https://resend.com) (recommended, free tier available)
  - [Brevo](https://brevo.com) (formerly Sendinblue)
  - Any SMTP server (Gmail, Outlook, SendGrid, Mailgun, etc.)

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/your-username/mail-engine.git
cd mail-engine
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
MAIL_PROVIDER=resend
RESEND_API_KEY=re_your_api_key
MAIL_FROM="Your Company" <noreply@yourdomain.com>
MAIL_ENGINE_API_KEY=sk_live_your_secure_key
APP_NAME=Your Company
APP_URL=https://yourdomain.com
```

### 4. Run locally

```bash
npm run dev
```

API runs on port 3000 (Vercel dev), dashboard on port 5173.

## Provider Configuration

### Resend (default)

1. Create a [Resend](https://resend.com) account
2. Verify your sending domain
3. Create an API key
4. Set `MAIL_PROVIDER=resend` and `RESEND_API_KEY` in `.env`

### Brevo

1. Create a [Brevo](https://brevo.com) account
2. Generate an SMTP/API key
3. Set `MAIL_PROVIDER=brevo` and `BREVO_API_KEY` in `.env`

### SMTP

1. Use any SMTP server (Gmail, Outlook, etc.)
2. Set `MAIL_PROVIDER=smtp` and SMTP credentials in `.env`

## Vercel Deployment

1. Push your code to GitHub
2. Import the project in [Vercel](https://vercel.com)
3. Add your environment variables in Vercel project settings
4. Deploy

See `docs/vercel-deployment.md` for detailed instructions.

## Node.js Integration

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

// OTP email
await mail.sendTemplated({
  template: 'otp',
  to: 'user@example.com',
  variables: {
    name: 'John',
    otp: '123456',
    expiry: '10',
  },
});

// Contact form (thank-you to user + notification to admin)
await mail.sendTemplated({
  template: 'contact-thank-you',
  to: 'visitor@example.com',
  variables: { name: 'Visitor' },
});

await mail.sendTemplated({
  template: 'contact-admin-notification',
  to: 'admin@example.com',
  variables: {
    name: 'Visitor',
    email: 'visitor@example.com',
    subject: 'Question',
    message: 'Hello!',
    date: new Date().toLocaleString(),
  },
});
```

## React + Vite Integration

**Never put secret keys in `VITE_` environment variables.** Your frontend should call your own backend, which calls Mail Engine.

```tsx
// Your frontend
const handleSubmit = async (formData: FormData) => {
  const response = await fetch('https://your-backend.com/api/contact', {
    method: 'POST',
    body: JSON.stringify(formData),
  });
};

// Your backend calls Mail Engine
import { MailEngineSDK } from '@mail-engine/node-sdk';
const mail = new MailEngineSDK();
await mail.sendTemplated({
  template: 'contact-thank-you',
  to: formData.email,
  variables: { name: formData.name },
});
```

See `examples/react-vite/` for a complete example.

## Java Integration

```java
import java.net.uri.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

String json = "{\"template\":\"welcome\",\"to\":\"customer@example.com\",\"variables\":{\"name\":\"John\"}}";

HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("https://your-mail-engine.com/api/v1/emails/send"))
    .header("Authorization", "Bearer sk_live_your_key")
    .header("Content-Type", "application/json")
    .POST(HttpRequest.BodyPublishers.ofString(json))
    .build();

HttpResponse<String> response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
```

## PHP Integration

```php
$data = json_encode([
    'template' => 'welcome',
    'to' => 'customer@example.com',
    'variables' => ['name' => 'John', 'company_name' => 'Acme Inc']
]);

$ch = curl_init('https://your-mail-engine.com/api/v1/emails/send');
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $data);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Authorization: Bearer sk_live_your_key',
    'Content-Type: application/json'
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$response = curl_exec($ch);
curl_close($ch);
```

## HTML Form Integration

```html
<form action="https://your-backend.com/api/contact" method="POST">
  <input type="text" name="name" placeholder="Name" required>
  <input type="email" name="email" placeholder="Email" required>
  <input type="text" name="subject" placeholder="Subject">
  <textarea name="message" placeholder="Message" required></textarea>
  <button type="submit">Send</button>
</form>
```

Your backend then calls Mail Engine to send thank-you and notification emails.

## Email Templates

| Template | Purpose |
|----------|---------|
| `otp` | One-time password verification |
| `welcome` | Welcome new users |
| `password-reset` | Password reset link |
| `email-verification` | Verify email address |
| `contact-thank-you` | Auto-reply to contact form submitter |
| `contact-admin-notification` | Notify admin of new contact |
| `order-confirmation` | Confirm customer orders |
| `account-created` | Confirm account creation |
| `account-activity` | Notify of account activity |
| `generic-notification` | Custom notification |

All templates support: company logo, company name, brand color, heading, dynamic content, footer, support email, website URL, responsive design, HTML and plain-text.

## Security

- **Never** expose `MAIL_ENGINE_API_KEY` in frontend code
- **Never** commit `.env` to version control
- **Never** allow arbitrary From addresses — `MAIL_FROM` is enforced
- Contact forms use visitor email as `Reply-To`, not `From`
- OTPs and reset tokens are never logged
- All user-provided template variables are HTML-escaped
- Rate limiting on all API endpoints
- Provider webhook signature verification (configure `PROVIDER_WEBHOOK_SECRET`)

See `docs/security.md` for full details.

## Known Limitations

- v1 sends one transactional email per request (no bulk campaigns)
- In-memory rate limiting resets on serverless cold starts (use Redis/Upstash for production)
- No persistent usage analytics (provider logs are authoritative)
- No persistent retry queue (implement with BullMQ + Redis in v2)

## Contributing

See `CONTRIBUTING.md` for guidelines.

## License

MIT License — free for personal and commercial use.
