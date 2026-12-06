require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { MailSender, sendMail, listTemplates, DEFAULT_SUBJECTS } = require('./src/mailer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize mail sender (loads SMTP from .env by default)
const mailSender = new MailSender();

// ---- API Routes ----

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'mail-sender-api', timestamp: new Date().toISOString() });
});

// List available templates
app.get('/api/templates', (_req, res) => {
  res.json({ success: true, templates: listTemplates(), subjects: DEFAULT_SUBJECTS });
});

// Get current SMTP config (password excluded)
app.get('/api/smtp-config', (_req, res) => {
  res.json({ success: true, config: mailSender.getConfig() });
});

// Save / update SMTP config at runtime (from dashboard panel)
app.post('/api/smtp-config', async (req, res) => {
  try {
    const config = mailSender.setSmtpConfig(req.body);
    res.json({ success: true, config, message: 'SMTP config updated' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Send custom email
app.post('/api/send-mail', async (req, res) => {
  try {
    const result = await mailSender.send(req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Send a topic-based email (otp, thank-you, welcome, notification)
app.post('/api/send-topic', async (req, res) => {
  try {
    const result = await mailSender.sendTopic(req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Send OTP email
app.post('/api/send-otp', async (req, res) => {
  try {
    const result = await mailSender.sendOTP(req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Contact form submission (sends notification + auto-reply)
app.post('/api/contact', async (req, res) => {
  try {
    const result = await mailSender.sendContact(req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Serve dashboard UI
app.get('/dashboard', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// Serve contact form
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Mail Sender API running on http://localhost:${PORT}`);
    console.log(`Dashboard: http://localhost:${PORT}/dashboard`);
    console.log(`Contact form: http://localhost:${PORT}/`);
  });
}

module.exports = app;
