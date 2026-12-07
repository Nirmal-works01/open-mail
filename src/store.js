'use strict';

/**
 * Persistent configuration + submission store.
 *
 * Settings are saved to data/settings.json (owner-only local file, git-ignored)
 * and mirrored into .env so the same credentials work for other processes.
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config();

const ROOT = path.join(__dirname, '..');
const DATA_DIR = process.env.MAIL_ENGINE_DATA_DIR
  ? path.resolve(process.env.MAIL_ENGINE_DATA_DIR)
  : path.join(ROOT, 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');
const ENV_FILE = process.env.MAIL_ENGINE_ENV_FILE
  ? path.resolve(process.env.MAIL_ENGINE_ENV_FILE)
  : path.join(ROOT, '.env');

const MAX_SUBMISSIONS = 300;
const EVENT_IDS = ['contact', 'demo', 'pricing', 'support'];

const DEFAULT_EVENTS = {
  contact: {
    label: 'General contact',
    enabled: true,
    subject: 'Thanks for reaching out to {{company}}',
    heading: 'Thanks, {{name}} — we got your message',
    intro: 'Our team has received your message and will reply shortly.',
    body:
      'Hi {{name}},\n\n' +
      'Thanks for contacting {{company}} on {{date}}. We have received your message and a member of our team will get back to you within one business day.\n\n' +
      'If anything is urgent, simply reply to this email and we will pick it up right away.\n\n' +
      '— The {{company}} team',
    ctaLabel: 'Visit our website',
    ctaUrl: '',
  },
  demo: {
    label: 'Demo request',
    enabled: true,
    subject: 'Your {{company}} demo request',
    heading: 'Your demo request is confirmed, {{name}}',
    intro: 'We will reach out shortly to schedule a time that works for you.',
    body:
      'Hi {{name}},\n\n' +
      'Thank you for requesting a demo of {{company}}. We received your request on {{date}} and will contact you at {{email}} to confirm a slot.\n\n' +
      'Demos usually take 20–30 minutes and are tailored to your team, so feel free to mention anything specific you would like to see.\n\n' +
      '— The {{company}} team',
    ctaLabel: 'Visit our website',
    ctaUrl: '',
  },
  pricing: {
    label: 'Pricing question',
    enabled: true,
    subject: 'Your {{company}} pricing question',
    heading: 'Thanks for your interest, {{name}}',
    intro: 'A specialist is preparing the details you asked for.',
    body:
      'Hi {{name}},\n\n' +
      'Thanks for reaching out about pricing. We received your question on {{date}} and will send a tailored quote shortly.\n\n' +
      'If you would like to talk it through, reply to this email and we will arrange a quick call.\n\n' +
      '— The {{company}} team',
    ctaLabel: 'Visit our website',
    ctaUrl: '',
  },
  support: {
    label: 'Support request',
    enabled: true,
    subject: 'We received your support request',
    heading: 'Support request received',
    intro: 'Our support team is already looking into it.',
    body:
      'Hi {{name}},\n\n' +
      'Your support request reached {{company}} on {{date}}. We will follow up at {{email}} as soon as possible.\n\n' +
      'To help us move faster, you can reply to this email with any screenshots or extra details.\n\n' +
      '— The {{company}} support team',
    ctaLabel: 'Visit our website',
    ctaUrl: '',
  },
};

/* ------------------------------------------------------------------ utils */

function env(name, fallback = '') {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`[store] Could not read ${path.basename(file)}: ${err.message}`);
    return fallback;
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function text(value, max = 500) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function bool(value, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

const PLACEHOLDER_RE = /^(your[-_ ]|you@yourcompany|sk_live_(your|change|test|example)|re_your_|xkeysib-your)|@example\.com$/i;

/** True for empty values and the sample values shipped in .env.example. */
function isPlaceholder(value) {
  const text = String(value === undefined || value === null ? '' : value).trim();
  return text === '' || PLACEHOLDER_RE.test(text);
}

function parseFrom(value) {
  const raw = String(value || '').trim();
  const match = raw.match(/^"?([^"<]*?)"?\s*<([^>]+)>$/);
  if (match) return { name: match[1].trim(), email: match[2].trim() };
  return { name: '', email: raw };
}

function formatFrom(sender) {
  const email = String((sender && sender.email) || '').trim();
  const name = String((sender && sender.name) || '').trim();
  if (!email) return '';
  return name ? `"${name.replace(/"/g, '')}" <${email}>` : email;
}

/* --------------------------------------------------------------- defaults */

function defaults() {
  const from = parseFrom(env('MAIL_FROM', env('SMTP_FROM', '')));
  const smtpUser = env('SMTP_USER');
  const adminEmail = env('ADMIN_EMAIL', from.email || smtpUser);

  return {
    company: {
      name: env('APP_NAME', 'Mail Engine'),
      tagline: 'Automated replies for every form submission.',
      website: env('APP_URL'),
      supportEmail: env('MAIL_REPLY_TO', adminEmail),
      brandColor: '#4f46e5',
      logoUrl: '',
    },
    sender: {
      name: from.name || env('APP_NAME', 'Mail Engine'),
      email: from.email || smtpUser,
    },
    smtp: {
      host: env('SMTP_HOST', 'smtp.gmail.com'),
      port: Number(env('SMTP_PORT', '587')) || 587,
      secure: env('SMTP_SECURE', 'false') === 'true',
      user: smtpUser,
      pass: env('SMTP_PASSWORD', env('SMTP_PASS')),
    },
    admin: {
      email: adminEmail,
    },
    automation: {
      enabled: env('AUTO_REPLY_ENABLED', 'true') !== 'false',
      autoReply: true,
      notifyAdmin: true,
      events: JSON.parse(JSON.stringify(DEFAULT_EVENTS)),
    },
    updatedAt: null,
  };
}

function mergeEvents(baseEvents, savedEvents) {
  const merged = {};
  for (const id of EVENT_IDS) {
    const base = baseEvents[id] || DEFAULT_EVENTS[id];
    const saved = (savedEvents && savedEvents[id]) || {};
    merged[id] = {
      label: text(saved.label, 60) || base.label,
      enabled: bool(saved.enabled, base.enabled),
      subject: typeof saved.subject === 'string' ? saved.subject.slice(0, 200) : base.subject,
      heading: typeof saved.heading === 'string' ? saved.heading.slice(0, 160) : base.heading,
      intro: typeof saved.intro === 'string' ? saved.intro.slice(0, 400) : base.intro,
      body: typeof saved.body === 'string' ? saved.body.slice(0, 4000) : base.body,
      ctaLabel: typeof saved.ctaLabel === 'string' ? saved.ctaLabel.slice(0, 60) : base.ctaLabel,
      ctaUrl: typeof saved.ctaUrl === 'string' ? saved.ctaUrl.slice(0, 300) : base.ctaUrl,
    };
  }
  return merged;
}

/* --------------------------------------------------------------- settings */

function loadSettings() {
  const base = defaults();
  const saved = readJson(SETTINGS_FILE, null);
  if (!saved || typeof saved !== 'object') return base;

  return {
    company: { ...base.company, ...(saved.company || {}) },
    sender: { ...base.sender, ...(saved.sender || {}) },
    smtp: { ...base.smtp, ...(saved.smtp || {}) },
    admin: { ...base.admin, ...(saved.admin || {}) },
    automation: {
      ...base.automation,
      ...(saved.automation || {}),
      events: mergeEvents(base.automation.events, saved.automation && saved.automation.events),
    },
    updatedAt: saved.updatedAt || null,
  };
}

function envValue(value) {
  const raw = String(value === undefined || value === null ? '' : value);
  if (raw === '') return '';
  if (/^[A-Za-z0-9_./:@+\-]+$/.test(raw)) return raw;
  return `"${raw.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function writeEnv(entries) {
  let content = '';
  try {
    if (fs.existsSync(ENV_FILE)) content = fs.readFileSync(ENV_FILE, 'utf8');
  } catch (err) {
    console.error(`[store] Could not read .env: ${err.message}`);
  }

  for (const [key, value] of Object.entries(entries)) {
    if (value === undefined) continue;
    const line = `${key}=${envValue(value)}`;
    const pattern = new RegExp(`^${key}=.*$`, 'm');
    if (pattern.test(content)) {
      content = content.replace(pattern, line);
    } else {
      content = `${content.replace(/\s*$/, '')}\n${line}\n`;
    }
    process.env[key] = String(value);
  }

  try {
    fs.writeFileSync(ENV_FILE, content, 'utf8');
  } catch (err) {
    console.error(`[store] Could not write .env (settings are still saved): ${err.message}`);
  }
}

function isSenderConfigured(settings) {
  const s = settings || loadSettings();
  if (!s.smtp || !s.sender) return false;
  return Boolean(
    s.smtp.host &&
      !isPlaceholder(s.smtp.host) &&
      !isPlaceholder(s.smtp.user) &&
      !isPlaceholder(s.smtp.pass) &&
      !isPlaceholder(s.sender.email)
  );
}

function getApiKey() {
  const key = String(process.env.MAIL_ENGINE_API_KEY || '').trim();
  return isPlaceholder(key) ? '' : key;
}

function maskKey(key) {
  if (!key) return '';
  if (key.length <= 10) return `${key.slice(0, 2)}••••`;
  return `${key.slice(0, 6)}••••${key.slice(-4)}`;
}

function saveSettings(patch = {}) {
  const current = loadSettings();
  const next = JSON.parse(JSON.stringify(current));

  // A field only changes when the client sends it, so partial patches never
  // wipe unrelated configuration.
  const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  if (patch.company && typeof patch.company === 'object') {
    const company = patch.company;
    next.company = {
      name: has(company, 'name') ? text(company.name, 80) || current.company.name : current.company.name,
      tagline: has(company, 'tagline')
        ? text(company.tagline, 120) || current.company.tagline
        : current.company.tagline,
      website: has(company, 'website') ? text(company.website, 200) : current.company.website,
      supportEmail: has(company, 'supportEmail')
        ? text(company.supportEmail, 160)
        : current.company.supportEmail,
      brandColor:
        has(company, 'brandColor') && /^#[0-9a-fA-F]{6}$/.test(company.brandColor || '')
          ? company.brandColor
          : current.company.brandColor,
      logoUrl: has(company, 'logoUrl') ? text(company.logoUrl, 400) : current.company.logoUrl,
    };
  }

  if (patch.sender && typeof patch.sender === 'object') {
    next.sender = {
      name: has(patch.sender, 'name')
        ? text(patch.sender.name, 80) || current.sender.name
        : current.sender.name,
      email: has(patch.sender, 'email')
        ? text(patch.sender.email, 160) || current.sender.email
        : current.sender.email,
    };
  }

  if (patch.smtp && typeof patch.smtp === 'object') {
    const smtp = patch.smtp;
    const portRaw = Number(smtp.port);
    const port = Number.isInteger(portRaw) && portRaw > 0 && portRaw <= 65535 ? portRaw : current.smtp.port;
    const pass = typeof smtp.pass === 'string' ? smtp.pass.trim() : '';
    next.smtp = {
      host: has(smtp, 'host') ? text(smtp.host, 200) || current.smtp.host : current.smtp.host,
      port: has(smtp, 'port') ? port : current.smtp.port,
      secure: has(smtp, 'secure') ? bool(smtp.secure, current.smtp.secure) : current.smtp.secure,
      user: has(smtp, 'user') ? text(smtp.user, 200) || current.smtp.user : current.smtp.user,
      pass: pass || current.smtp.pass,
    };
  }

  if (patch.admin && typeof patch.admin === 'object') {
    next.admin = {
      email: has(patch.admin, 'email') ? text(patch.admin.email, 160) : current.admin.email,
    };
  }

  if (patch.automation && typeof patch.automation === 'object') {
    const auto = patch.automation;
    next.automation = {
      enabled: bool(auto.enabled, current.automation.enabled),
      autoReply: bool(auto.autoReply, current.automation.autoReply),
      notifyAdmin: bool(auto.notifyAdmin, current.automation.notifyAdmin),
      events: mergeEvents(current.automation.events, auto.events || {}),
    };
  }

  const apiKey = typeof patch.apiKey === 'string' ? patch.apiKey.trim() : '';
  next.updatedAt = new Date().toISOString();

  writeJson(SETTINGS_FILE, next);

  writeEnv({
    SMTP_HOST: next.smtp.host,
    SMTP_PORT: String(next.smtp.port),
    SMTP_SECURE: String(next.smtp.secure),
    SMTP_USER: next.smtp.user,
    SMTP_PASSWORD: next.smtp.pass,
    MAIL_FROM: formatFrom(next.sender),
    MAIL_REPLY_TO: next.company.supportEmail,
    ADMIN_EMAIL: next.admin.email,
    APP_NAME: next.company.name,
    APP_URL: next.company.website,
    MAIL_ENGINE_API_KEY: apiKey.length >= 8 ? apiKey : undefined,
  });

  return next;
}

function adminSettings(settings) {
  const s = settings || loadSettings();
  const key = getApiKey();
  return {
    company: s.company,
    sender: s.sender,
    smtp: {
      host: s.smtp.host,
      port: s.smtp.port,
      secure: s.smtp.secure,
      user: s.smtp.user,
      hasPassword: Boolean(s.smtp.pass),
    },
    admin: s.admin,
    automation: s.automation,
    events: EVENT_IDS.map((id) => ({ id, label: s.automation.events[id].label })),
    senderConfigured: isSenderConfigured(s),
    apiKey: key ? maskKey(key) : '',
    apiKeyConfigured: Boolean(key),
    updatedAt: s.updatedAt,
  };
}

function siteConfig() {
  const s = loadSettings();
  return {
    company: {
      name: s.company.name,
      tagline: s.company.tagline,
      website: s.company.website,
      supportEmail: s.company.supportEmail,
      brandColor: s.company.brandColor,
      logoUrl: s.company.logoUrl,
    },
    events: EVENT_IDS.map((id) => {
      const preset = s.automation.events[id];
      const company = s.company.name || '';
      const withCompany = (value) => String(value || '').replace(/\{\{\s*company\s*\}\}/g, company);
      return {
        id,
        label: preset.label,
        enabled: preset.enabled && s.automation.enabled && s.automation.autoReply,
        preview: {
          heading: withCompany(preset.heading),
          intro: withCompany(preset.intro),
          ctaLabel: withCompany(preset.ctaLabel),
        },
      };
    }),
    senderConfigured: isSenderConfigured(s),
    automationEnabled: s.automation.enabled && s.automation.autoReply,
  };
}

/* ------------------------------------------------------------ submissions */

function getSubmissions(limit = 100) {
  const list = readJson(SUBMISSIONS_FILE, []);
  if (!Array.isArray(list)) return [];
  return list.slice(0, Math.max(1, limit));
}

function addSubmission(entry) {
  const list = readJson(SUBMISSIONS_FILE, []);
  const next = [entry, ...(Array.isArray(list) ? list : [])].slice(0, MAX_SUBMISSIONS);
  writeJson(SUBMISSIONS_FILE, next);
  return entry;
}

function clearSubmissions() {
  writeJson(SUBMISSIONS_FILE, []);
}

function submissionStats() {
  const list = getSubmissions(MAX_SUBMISSIONS);
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  return {
    total: list.length,
    today: list.filter((row) => new Date(row.at).getTime() >= startOfToday.getTime()).length,
    last7Days: list.filter((row) => new Date(row.at).getTime() >= weekAgo).length,
    autoReplies: list.filter((row) => row.autoReply === 'sent').length,
    adminNotifications: list.filter((row) => row.adminNotification === 'sent').length,
    failed: list.filter((row) => row.autoReply === 'failed').length,
  };
}

module.exports = {
  ROOT,
  DATA_DIR,
  ENV_FILE,
  EVENT_IDS,
  DEFAULT_EVENTS,
  MAX_SUBMISSIONS,
  loadSettings,
  saveSettings,
  adminSettings,
  siteConfig,
  isSenderConfigured,
  isPlaceholder,
  getApiKey,
  maskKey,
  formatFrom,
  parseFrom,
  getSubmissions,
  addSubmission,
  clearSubmissions,
  submissionStats,
};
