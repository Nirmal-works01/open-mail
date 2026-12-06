// examples/nodejs/send-email.ts
import { MailEngineSDK } from '@mail-engine/node-sdk';

async function main() {
  const mail = new MailEngineSDK();

  try {
    const result = await mail.sendTemplated({
      template: 'welcome',
      to: 'customer@example.com',
      variables: {
        name: 'John',
        company_name: 'Acme Inc',
        support_email: 'support@acme.com',
        app_url: 'https://acme.com',
      },
    });
    console.log('Email sent:', result);
  } catch (err) {
    console.error('Failed:', err);
  }
}

main();