# Mail Sender

[![Node.js](https://img.shields.io/badge/Node.js-18+-green?logo=node.js)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-black?logo=express)](https://expressjs.com/)
[![Nodemailer](https://img.shields.io/badge/Nodemailer-6.x-blue)](https://nodemailer.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Free & Open Source](https://img.shields.io/badge/Free-Open%20Source-brightgreen)](LICENSE)

A complete, free, and open-source email sending tool for your website. Send custom emails, handle contact forms with auto-replies, and use pre-structured HTML templates — all powered by **Node.js + Express + Nodemailer**.

## 🚀 Features

- ✉️ **Send custom emails** via any SMTP provider (Gmail, Outlook, SendGrid, Mailgun, etc.)
- 📬 **Contact form** — notifies you AND sends an auto-reply to the submitter
- 🎨 **Pre-structured HTML templates** (`welcome.html`, `notification.html`)
- 🖥️ **Dashboard UI** — configure SMTP, test connections, send emails, manage templates
- 🔌 **Developer API** — importable `MailSender` class for your own projects
- 🌐 **REST API** — `/api/send-mail`, `/api/contact`, `/api/templates`, `/api/health`
- 💰 **100% free** — use Gmail App Passwords or any free SMTP service

## 📁 Project Structure

```
mail-sender/
├── server.js              # Express server + REST API
├── run.bat                # Windows startup script
├── package.json           # Dependencies
├── .env.example           # SMTP config template
├── README.md              # This file
├── LICENSE                # MIT License
├── src/
│   └── mailer.js          # Core mail module (importable by developers)
├── public/
│   ├── index.html         # Public contact form
│   ├── dashboard.html     # Admin dashboard UI
│   ├── style.css          # Contact form styles
│   ├── script.js          # Contact form logic
│   ├── dashboard.css      # Dashboard styles
│   └── dashboard.js       # Dashboard logic
└── templates/
    ├── welcome.html       # Auto-reply to form submitter
    └── notification.html  # Notification to site owner
```

## 🛠️ Quick Start

### 1. Clone the repo
```bash
git clone https://github.com/your-username/mail-sender.git
cd mail-sender
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment
```bash
copy .env.example .env   # Windows
cp .env.example .env     # Mac/Linux
```

Edit `.env` with your SMTP credentials:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Mail Sender" <your-email@gmail.com>
ADMIN_EMAIL=your-email@gmail.com
PORT=3000
```

### 4. Run the server

**Windows:**
```bash
run.bat
```

**Or manually:**
```bash
npm start
```

Open your browser:
- **Dashboard:** `http://localhost:3000/dashboard`
- **Contact Form:** `http://localhost:3000/`

## 🔌 Using the API in Your Code

Developers can import the `MailSender` class directly into their Node.js projects:

### Install
```bash
npm install nodemailer dotenv
```

### Import & Use
```js
const { MailSender, sendMail } = require('./src/mailer');

// Option 1: Using the class (reusable transporter)
const mail = new MailSender({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  user: process.env.SMTP_USER,
  pass: process.env.SMTP_PASS,
  from: '"My Site" <no-reply@example.com>',
});

async function example() {
  // Send a custom email
  await mail.send({
    to: 'customer@example.com',
    subject: 'Welcome!',
    html: '<h1>Hello</h1><p>Thanks for signing up.</p>',
  });

  // Use a pre-structured template
  await mail.send({
    to: 'customer@example.com',
    template: 'welcome',
    templateData: { name: 'John', date: '2026-12-06' },
  });

  // Handle a contact form (sends notification + auto-reply)
  await mail.sendContact({
    name: 'John Doe',
    email: 'john@example.com',
    subject: 'Hello',
    message: 'I have a question about your service.',
  });
}

// Option 2: Quick standalone function
sendMail({
  to: 'user@example.com',
  subject: 'Hi',
  html: '<b>Hello World</b>',
}).then(console.log).catch(console.error);
```

### List Available Templates
```js
const { listTemplates } = require('./src/mailer');
console.log(listTemplates()); // ['welcome', 'notification']
```

## 📡 REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/templates` | List available templates |
| `POST` | `/api/send-mail` | Send a custom email |
| `POST` | `/api/contact` | Contact form (notify + auto-reply) |

### POST /api/send-mail

**Body:**
```json
{
  "to": "recipient@example.com",
  "subject": "Hello",
  "html": "<b>Custom HTML</b>",
  "text": "Plain text fallback",
  "template": "welcome",
  "templateData": { "name": "John", "date": "2026-12-06" },
  "from": "Sender <sender@example.com>"
}
```

### POST /api/contact

**Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "subject": "Inquiry",
  "message": "I have a question..."
}
```

Sends a notification to the admin email and an auto-reply to the submitter.

## 📧 Templates

| Template | Purpose |
|----------|---------|
| `welcome.html` | Auto-reply sent to contact form submitter |
| `notification.html` | Notification email sent to site owner |

Templates use `{{variable}}` placeholders that get replaced at send time.

## 🔐 Gmail Setup (Free SMTP)

1. Enable **2-Factor Authentication** on your Google Account
2. Go to Google Account → Security → **App passwords**
3. Generate an app password for "Mail"
4. Use your Gmail as `SMTP_USER` and the app password as `SMTP_PASS`

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first to discuss what you'd like to change.

1. Fork the repo
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the **MIT License** — free for personal and commercial use.

See [LICENSE](LICENSE) for details.

---

Made with ❤️ for the open-source community. Free forever.
"# open-mail" 
"# open-mail" 
"# open-mail" 
