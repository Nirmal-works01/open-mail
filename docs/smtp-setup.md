# SMTP Setup

When using `MAIL_PROVIDER=smtp`, Mail Engine uses Nodemailer to connect to any SMTP server.

## Common SMTP settings

### Gmail
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your@gmail.com
SMTP_PASSWORD=your-app-password
```
*Note: Use an App Password, not your regular Gmail password. Enable 2FA first.*

### Outlook / Office 365
```
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false
```

### SendGrid SMTP
```
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your_sendgrid_api_key
```

### Mailgun SMTP
```
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=your_smtp_user
SMTP_PASSWORD=your_smtp_password
```

## Testing SMTP

Use the test endpoint:
```bash
curl -X POST http://localhost:3000/api/v1/emails/test \
  -H "Authorization: Bearer sk_live_your_key" \
  -H "Content-Type: application/json" \
  -d '{"to":"your-email@example.com","template":"welcome"}'
```

Or check provider health:
```bash
curl http://localhost:3000/api/health
```
