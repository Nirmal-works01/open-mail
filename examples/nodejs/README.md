# Node.js Example

## Install

```bash
npm install @mail-engine/node-sdk
```

## Usage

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

// Contact form: thank-you + admin notification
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
    subject: 'Question about pricing',
    message: 'Hello, I have a question.',
    date: new Date().toLocaleString(),
  },
});

// Check provider health
const health = await mail.health();
console.log(health);
```
