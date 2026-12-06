# Troubleshooting

## Emails not sending

1. Check `MAIL_PROVIDER` matches your configured credentials
2. Verify `MAIL_FROM` is a verified sender address with your provider
3. Check `MAIL_ENGINE_API_KEY` is set correctly
4. Run `GET /api/health` to see provider status
5. Use `POST /api/v1/emails/test` to send a test email

## SMTP connection errors

1. Verify `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`
2. For Gmail, use an App Password (not your regular password)
3. Ensure `SMTP_SECURE` is `false` for port 587, `true` for 465
4. Check firewall/network allows outbound SMTP

## API returns 401

1. Verify `MAIL_ENGINE_API_KEY` is set
2. Send `Authorization: Bearer <key>` header
3. Ensure no extra whitespace in the key

## Rate limited (429)

1. Wait for the rate limit window to reset
2. For production, use Redis/Upstash for persistent rate limiting

## Vercel deployment issues

1. Ensure you're using Node.js runtime (not Edge)
2. Add all environment variables in Vercel project settings
3. Check function logs in Vercel dashboard
