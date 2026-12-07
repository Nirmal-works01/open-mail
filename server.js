'use strict';

require('dotenv').config();

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const path = require('path');

const store = require('./src/store');
const { MailEngine, listTemplates, DEFAULT_SUBJECTS } = require('./src/mailer');

const app = express();
const PORT = process.env.PORT || 3000;
const engine = new MailEngine();

app.disable('x-powered-by');
app.use(cors());
app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: true, limit: '200kb' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

/* ------------------------------------------------------------------- auth */

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  try {
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Bearer key auth. If MAIL_ENGINE_API_KEY is not set the dashboard is open on
 * localhost so a first-time owner can finish setup, with a visible warning.
 */
function requireAuth(req, res, next) {
  const key = store.getApiKey();
  if (!key) {
    req.openAccess = true;
    return next();
  }

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Missing API key. Open the dashboard and enter your MAIL_ENGINE_API_KEY.',
    });
  }
  if (!safeEqual(token, key)) {
    return res.status(401).json({ success: false, error: 'Invalid API key.' });
  }
  return next();
}

/* ------------------------------------------------------------ rate limiting */

function rateLimit({ windowMs = 10 * 60 * 1000, max = 20, message } = {}) {
  const hits = new Map();

  return (req, res, next) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = hits.get(ip);

    if (!entry || now > entry.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      const retry = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retry));
      return res.status(429).json({
        success: false,
        error: message || 'Too many requests. Please try again in a few minutes.',
      });
    }
    return next();
  };
}

const contactLimiter = rateLimit({
  windowMs: Number(process.env.CONTACT_RATE_LIMIT_WINDOW_MS || 10 * 60 * 1000),
  max: Number(process.env.CONTACT_RATE_LIMIT_MAX || 20),
  message: 'Too many submissions from this network. Please try again shortly.',
});

/* ----------------------------------------------------------- public routes */

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'mail-engine',
    senderConfigured: store.isSenderConfigured(),
    timestamp: new Date().toISOString(),
  });
});

/** Data the public landing page needs: branding + request types. */
app.get('/api/site-config', (_req, res) => {
  res.json({ success: true, ...store.siteConfig() });
});

app.get('/api/templates', (_req, res) => {
  res.json({ success: true, templates: listTemplates(), subjects: DEFAULT_SUBJECTS });
});

/** Visitor-facing form endpoint. Public on purpose; owner credentials stay server-side. */
app.post('/api/contact', contactLimiter, async (req, res) => {
  try {
    const result = await engine.sendContact(req.body || {});
    res.json({
      success: true,
      autoReply: result.autoReply,
      adminNotification: result.adminNotification,
      message:
        result.autoReply === 'sent'
          ? 'Your message was sent and a confirmation email is on its way.'
          : 'Your message was sent to our team.',
    });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------- protected routes */

app.get('/api/settings', requireAuth, (_req, res) => {
  const settings = store.adminSettings();
  res.json({
    success: true,
    settings,
    defaults: store.DEFAULT_EVENTS,
    openAccess: !store.getApiKey(),
  });
});

app.post('/api/settings', requireAuth, (req, res) => {
  try {
    const saved = store.saveSettings(req.body || {});
    res.json({
      success: true,
      settings: store.adminSettings(saved),
      openAccess: !store.getApiKey(),
      message: 'Settings saved.',
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/** Kept for backwards compatibility with earlier clients. */
app.get('/api/smtp-config', requireAuth, (_req, res) => {
  const s = store.adminSettings();
  res.json({
    success: true,
    config: {
      host: s.smtp.host,
      port: s.smtp.port,
      secure: s.smtp.secure,
      user: s.smtp.user,
      from: store.formatFrom(s.sender),
      adminEmail: s.admin.email,
      hasPassword: s.smtp.hasPassword,
    },
  });
});

app.post('/api/smtp-config', requireAuth, (req, res) => {
  try {
    const body = req.body || {};
    const saved = store.saveSettings({
      smtp: {
        host: body.host,
        port: body.port,
        secure: body.secure,
        user: body.user,
        pass: body.pass,
      },
      sender: body.from ? store.parseFrom(body.from) : undefined,
      admin: body.adminEmail ? { email: body.adminEmail } : undefined,
    });
    res.json({ success: true, config: store.adminSettings(saved), message: 'SMTP config updated' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/test-connection', requireAuth, async (_req, res) => {
  try {
    const result = await engine.verify();
    res.json(result);
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/test-email', requireAuth, async (req, res) => {
  try {
    const result = await engine.sendTest({ to: (req.body || {}).to });
    res.json({ success: true, ...result, message: `Test email sent to ${result.to}` });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/preview', requireAuth, (req, res) => {
  try {
    const body = req.body || {};
    res.json(engine.renderPreview({ event: body.event, preset: body.preset }));
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.get('/api/submissions', requireAuth, (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, store.MAX_SUBMISSIONS);
  res.json({
    success: true,
    submissions: store.getSubmissions(limit),
    stats: store.submissionStats(),
  });
});

app.delete('/api/submissions', requireAuth, (_req, res) => {
  store.clearSubmissions();
  res.json({ success: true, message: 'Activity cleared.' });
});

app.post('/api/send-mail', requireAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const result = body.message && !body.html ? await engine.sendComposed(body) : await engine.send(body);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, error: err.message });
  }
});

app.post('/api/send-topic', requireAuth, async (req, res) => {
  try {
    res.json({ success: true, ...(await engine.sendTopic(req.body || {})) });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, error: err.message });
  }
});

app.post('/api/send-otp', requireAuth, async (req, res) => {
  try {
    res.json({ success: true, ...(await engine.sendOTP(req.body || {})) });
  } catch (err) {
    res.status(err.status || 400).json({ success: false, error: err.message });
  }
});

/* --------------------------------------------------------------- app pages */

app.get('/dashboard', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, error: 'Endpoint not found' });
  }
  return res.status(404).sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error('[server]', err);
  res.status(500).json({ success: false, error: 'Unexpected server error.' });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Mail Engine running on http://localhost:${PORT}`);
    console.log(`Dashboard : http://localhost:${PORT}/dashboard`);
    console.log(`Website   : http://localhost:${PORT}/`);
    if (!store.isSenderConfigured()) {
      console.log('Setup: open the dashboard and add your company mailbox to start sending.');
    }
    if (!store.getApiKey()) {
      console.warn('WARNING: MAIL_ENGINE_API_KEY is not set — the dashboard is open without a key.');
    }
  });
}

module.exports = app;
