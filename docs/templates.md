# Templates

Mail Engine includes 10 pre-built Handlebars templates:

| Template | File | Purpose |
|----------|------|---------|
| `otp` | `templates/otp/otp.hbs` | OTP verification |
| `welcome` | `templates/welcome/welcome.hbs` | Welcome email |
| `password-reset` | `templates/password-reset/password-reset.hbs` | Password reset |
| `email-verification` | `templates/email-verification/email-verification.hbs` | Email verification |
| `contact-thank-you` | `templates/contact/thank-you.hbs` | Contact auto-reply |
| `contact-admin-notification` | `templates/contact/admin-notification.hbs` | Admin notification |
| `order-confirmation` | `templates/order-confirmation/order-confirmation.hbs` | Order confirmation |
| `account-created` | `templates/account-created/account-created.hbs` | Account created |
| `account-activity` | `templates/account-activity/account-activity.hbs` | Account activity |
| `generic-notification` | `templates/generic-notification/generic-notification.hbs` | Custom notification |

## Common variables

| Variable | Description |
|----------|-------------|
| `company_name` | Your company name |
| `support_email` | Support email address |
| `app_url` | Your application URL |
| `logo_url` | Company logo image URL |
| `brand_color` | Brand color (hex) |
| `year` | Current year |

## OTP variables

| Variable | Description |
|----------|-------------|
| `name` | Recipient name |
| `otp` | The OTP code |
| `expiry` | Expiry time in minutes |

## Security

All user-provided variables are HTML-escaped using `{{variable}}`. Never put OTPs, passwords, or reset tokens in logs.

## Custom templates

Add `.hbs` files to the `templates/` directory. They are automatically discovered by the `TemplateRegistry`.
