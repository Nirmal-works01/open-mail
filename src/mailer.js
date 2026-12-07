'use strict';

/**
 * Mail Engine — form-to-inbox automation.
 *
 * A website form submission produces:
 *   1. an instant auto-reply to the visitor, using the preset for that event
 *   2. a notification to the site owner, with Reply-To set to the visitor
 *
 * All sending happens through the company's own SMTP mailbox (configured from
 * the dashboard and stored in src/store.js).
 */

require('dotenv').config();

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const store = require('./store');

const TEMPLATES_DIR = path.join(__dirname, '..', 'templates');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DEFAULT_SUBJECTS = {
  otp: 'Your One-Time Password (OTP)',
  'thank-you': 'Thank you for contacting us',
  welcome: 'Welcome aboard',
  notification: 'New submission on your website',
};

/* ------------------------------------------------------------------ helpers */

function httpError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function escapeHtml(value) {
  return String(value === undefined || value === null ? '' : value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );
}

/** Replace {{placeholders}} in plain-text presets. */
function fill(template, data) {
  return String(template === undefined || template === null ? '' : template).replace(
    /\{\{\s*([\w.]+)\s*\}\}/g,
    (_match, key) => {
      const value = key
        .split('.')
        .reduce((acc, part) => (acc === undefined || acc === null ? acc : acc[part]), data);
      return value === undefined || value === null ? '' : String(value);
    }
  );
}

function brandColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? value : '#4f46e5';
}

function safeUrl(value) {
  const url = String(value || '').trim();
  return /^(https?:\/\/|mailto:)/i.test(url) ? url : '';
}

function paragraphs(plain) {
  return escapeHtml(plain)
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map(
      (chunk) =>
        `<p style="margin:0 0 16px;font-size:15px;line-height:1.75;color:#3f4a5f;">${chunk.replace(
          /\n/g,
          '<br />'
        )}</p>`
    )
    .join('');
}

function plainFooter(settings) {
  const parts = [settings.company.name, settings.company.website, settings.company.supportEmail]
    .filter(Boolean)
    .join(' · ');
  return parts;
}

/* -------------------------------------------------------------- email shell */

function emailShell({ settings, preheader, title, lead, bodyHtml, cta, note }) {
  const color = brandColor(settings.company.brandColor);
  const company = escapeHtml(settings.company.name || 'Mail Engine');
  const website = safeUrl(settings.company.website);
  const support = String(settings.company.supportEmail || '').trim();
  const year = new Date().getFullYear();
  const logo = safeUrl(settings.company.logoUrl);

  const brandBlock = logo
    ? `<img src="${escapeHtml(logo)}" alt="${company}" height="32" style="height:32px;display:block;margin-bottom:14px;border:0;" />`
    : `<div style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.72);">${company}</div>`;

  const ctaBlock =
    cta && cta.url && cta.label
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="border-radius:10px;background:${color};">
           <a href="${escapeHtml(cta.url)}" style="display:inline-block;padding:13px 24px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${escapeHtml(
        cta.label
      )}</a>
         </td></tr></table>`
      : '';

  const websiteLink = website
    ? `<a href="${escapeHtml(website)}" style="color:#64748b;text-decoration:none;">${escapeHtml(
        website.replace(/^https?:\/\//, '')
      )}</a>`
    : '';
  const supportLink = support
    ? `<a href="mailto:${escapeHtml(support)}" style="color:#64748b;text-decoration:none;">${escapeHtml(
        support
      )}</a>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title || settings.company.name || 'Message')}</title>
</head>
<body style="margin:0;padding:0;background:#eef1f7;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader || '')}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f7;padding:36px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;box-shadow:0 18px 40px rgba(15,23,42,0.08);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
          <tr>
            <td style="background:${color};padding:30px 34px 34px;">
              ${brandBlock}
              <div style="margin-top:12px;font-size:23px;line-height:1.35;font-weight:700;color:#ffffff;">${escapeHtml(
                title || ''
              )}</div>
              ${
                lead
                  ? `<div style="margin-top:8px;font-size:15px;line-height:1.6;color:rgba(255,255,255,.85);">${escapeHtml(
                      lead
                    )}</div>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="padding:34px 34px 12px;">
              ${bodyHtml || ''}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:22px 34px 26px;background:#f8fafc;border-top:1px solid #e8ebf2;">
              <p style="margin:0 0 6px;font-size:12px;line-height:1.6;color:#8492a6;">
                Sent by ${company}${websiteLink ? ` · ${websiteLink}` : ''}${supportLink ? ` · ${supportLink}` : ''}
              </p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#9aa6b8;">
                ${note ? escapeHtml(note) : 'This is an automated message from a form submission.'} &copy; ${year} ${company}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/* --------------------------------------------------------- email builders */

function autoReplyData(settings, submission) {
  const now = new Date();
  return {
    name: submission.name || 'there',
    email: submission.email || '',
    company: settings.company.name,
    message: submission.message || '',
    subject: submission.subject || '',
    event: submission.eventLabel || '',
    date: now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
    year: now.getFullYear(),
  };
}

function buildAutoReply(settings, preset, submission) {
  const data = autoReplyData(settings, submission);
  const subject = fill(preset.subject, data).replace(/[\r\n]+/g, ' ').trim() || `Thanks for contacting ${settings.company.name}`;
  const title = fill(preset.heading, data).replace(/[\r\n]+/g, ' ').trim();
  const lead = fill(preset.intro, data).trim();
  const body = fill(preset.body, data);
  const ctaUrl = safeUrl(fill(preset.ctaUrl, data)) || safeUrl(settings.company.website);
  const ctaLabel = fill(preset.ctaLabel, data).trim();

  const html = emailShell({
    settings,
    preheader: lead || subject,
    title,
    lead: '',
    bodyHtml: paragraphs(body),
    cta: { label: ctaLabel, url: ctaUrl },
    note: 'You are receiving this because you submitted a form on our website.',
  });

  const text = [
    title,
    '',
    lead,
    '',
    body,
    '',
    ctaUrl ? `${ctaLabel || 'Open'}: ${ctaUrl}` : '',
    '',
    plainFooter(settings),
  ]
    .filter((line, index, arr) => !(line === '' && arr[index - 1] === ''))
    .join('\n');

  return { subject, html, text };
}

function buildAdminNotification(settings, preset, submission) {
  const safe = (value) => escapeHtml(value === undefined || value === null ? '—' : value);
  const subject = `New ${String(preset.label || 'website').toLowerCase()} — ${
    submission.subject || submission.name || 'no subject'
  }`;

  const row = (label, value) => `
    <tr>
      <td style="padding:10px 0;width:110px;vertical-align:top;font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#94a3b8;">${label}</td>
      <td style="padding:10px 0;font-size:15px;color:#1e293b;">${value}</td>
    </tr>`;

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-top:1px solid #eef1f6;">
      ${row('Name', safe(submission.name))}
      ${row('Email', `<a href="mailto:${safe(submission.email)}" style="color:#4f46e5;text-decoration:none;">${safe(submission.email)}</a>`)}
      ${row('Request', safe(preset.label))}
      ${row('Subject', safe(submission.subject || '—'))}
      ${row('Received', safe(new Date(submission.at).toLocaleString('en-US')))}
    </table>
    <div style="margin-top:20px;padding:18px 20px;background:#f8fafc;border:1px solid #e8ebf2;border-radius:12px;">
      <div style="font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:#94a3b8;margin-bottom:8px;">Message</div>
      <div style="font-size:15px;line-height:1.7;color:#334155;white-space:pre-wrap;">${safe(submission.message)}</div>
    </div>
    <p style="margin:24px 0 0;font-size:13px;line-height:1.6;color:#8492a6;">
      Reply to this email to answer ${safe(submission.name)} directly.
    </p>`;

  const html = emailShell({
    settings,
    preheader: `${submission.name} submitted the ${String(preset.label || 'contact').toLowerCase()} form`,
    title: `New ${String(preset.label || 'website').toLowerCase()}`,
    lead: submission.subject || `from ${submission.name}`,
    bodyHtml,
    cta: { label: `Reply to ${submission.name}`, url: submission.email ? `mailto:${submission.email}` : '' },
    note: 'Admin notification from your website forms.',
  });

  const text = [
    `New ${preset.label || 'form'} submission`,
    `Name: ${submission.name}`,
    `Email: ${submission.email}`,
    `Subject: ${submission.subject || '-'}`,
    `Received: ${new Date(submission.at).toLocaleString('en-US')}`,
    '',
    submission.message,
    '',
    plainFooter(settings),
  ].join('\n');

  return { subject, html, text };
}

function buildMessage(settings, { heading, message, ctaLabel, ctaUrl }) {
  const title = String(heading || '').trim() || `A message from ${settings.company.name}`;
  const body = String(message || '').trim();
  const html = emailShell({
    settings,
    preheader: body.split('\n')[0] || title,
    title,
    lead: '',
    bodyHtml: paragraphs(body),
    cta: { label: String(ctaLabel || '').trim(), url: safeUrl(ctaUrl) },
    note: 'Sent from the Mail Engine dashboard.',
  });
  const text = [title, '', body, '', plainFooter(settings)].join('\n');
  return { subject: title, html, text };
}

/* ------------------------------------------------------- legacy templates */

function loadTemplate(name) {
  const templatePath = path.join(TEMPLATES_DIR, `${name}.html`);
  if (!fs.existsSync(templatePath)) return null;
  return fs.readFileSync(templatePath, 'utf8');
}

function listTemplates() {
  if (!fs.existsSync(TEMPLATES_DIR)) return [];
  return fs
    .readdirSync(TEMPLATES_DIR)
    .filter((file) => file.endsWith('.html'))
    .map((file) => file.replace('.html', ''));
}

function renderTemplate(template, data = {}) {
  return String(template || '').replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_match, key) => {
    const value = key
      .split('.')
      .reduce((acc, part) => (acc === undefined || acc === null ? acc : acc[part]), data);
    return escapeHtml(value === undefined || value === null ? '' : value);
  });
}

/* ------------------------------------------------------------- MailEngine */

class MailEngine {
  settings() {
    return store.loadSettings();
  }

  transporter(settings) {
    const s = settings || this.settings();
    return nodemailer.createTransport({
      host: s.smtp.host,
      port: s.smtp.port,
      secure: Boolean(s.smtp.secure),
      auth: s.smtp.user ? { user: s.smtp.user, pass: s.smtp.pass } : undefined,
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }

  assertConfigured(settings) {
    if (!store.isSenderConfigured(settings)) {
      throw httpError(
        'The sending mailbox is not configured yet. Open the dashboard → Sender mailbox and save your company SMTP details.',
        400
      );
    }
  }

  async verify() {
    const s = this.settings();
    this.assertConfigured(s);
    await this.transporter(s).verify();
    return { success: true, message: `Connected to ${s.smtp.host} as ${s.smtp.user}` };
  }

  async send({ to, subject, text, html, template, templateData, replyTo, from } = {}) {
    const s = this.settings();
    if (!to) throw httpError('Recipient email (to) is required', 400);

    let finalHtml = html;
    let finalSubject = subject || 'New message';
    let finalText = text || '';

    if (template) {
      const content = loadTemplate(template);
      if (!content) throw httpError(`Template '${template}' not found`, 404);
      finalHtml = renderTemplate(content, templateData || {});
      if (!subject && templateData && templateData.subject) finalSubject = templateData.subject;
    }

    if (!finalHtml && !finalText) throw httpError('Either html, text, or template is required', 400);

    const info = await this.transporter(s).sendMail({
      from: from || store.formatFrom(s.sender),
      to,
      subject: finalSubject,
      text: finalText || undefined,
      html: finalHtml || undefined,
      replyTo: replyTo || s.company.supportEmail || undefined,
    });

    return {
      success: true,
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
    };
  }

  async sendComposed({ to, subject, heading, message, replyTo } = {}) {
    const s = this.settings();
    this.assertConfigured(s);
    if (!to) throw httpError('Recipient email (to) is required', 400);
    if (!EMAIL_RE.test(String(to).trim())) throw httpError('Please enter a valid recipient email.', 400);
    if (!String(message || '').trim()) throw httpError('Message body is required.', 400);

    const built = buildMessage(s, { heading: heading || subject, message });
    const info = await this.transporter(s).sendMail({
      from: store.formatFrom(s.sender),
      to: String(to).trim(),
      subject: String(subject || built.subject).replace(/[\r\n]+/g, ' ').trim(),
      text: built.text,
      html: built.html,
      replyTo: replyTo || s.company.supportEmail || undefined,
    });

    return { success: true, messageId: info.messageId, accepted: info.accepted };
  }

  async sendTopic({ to, topic, data = {}, replyTo } = {}) {
    if (!to) throw httpError('Recipient email (to) is required', 400);
    if (!topic) throw httpError('Topic is required', 400);
    const allowed = ['otp', 'thank-you', 'welcome', 'notification'];
    if (!allowed.includes(topic)) throw httpError(`Unknown topic '${topic}'`, 400);
    return this.send({ to, template: topic, templateData: data, replyTo });
  }

  async sendOTP({ to, code, purpose = 'verification', expiresIn = '10 minutes', replyTo } = {}) {
    if (!to) throw httpError('Recipient email (to) is required', 400);
    if (!code) throw httpError('OTP code is required', 400);
    return this.send({
      to,
      subject: DEFAULT_SUBJECTS.otp,
      template: 'otp',
      templateData: { code, purpose, expiresIn, year: new Date().getFullYear() },
      replyTo,
    });
  }

  async sendTest({ to } = {}) {
    const s = this.settings();
    this.assertConfigured(s);
    const recipient = String(to || s.sender.email || '').trim();
    if (!EMAIL_RE.test(recipient)) throw httpError('Enter a valid email address to receive the test.', 400);

    const built = buildMessage(s, {
      heading: 'Your mail setup works',
      message:
        `This is a test email from ${s.company.name}.\n\n` +
        `If you are reading it, your sender mailbox (${s.smtp.user}) is connected and auto-replies will go out from ${s.sender.email}.\n\n` +
        'Nothing else is needed — go and collect a form submission.',
      ctaLabel: 'Open the dashboard',
      ctaUrl: '',
    });

    const info = await this.transporter(s).sendMail({
      from: store.formatFrom(s.sender),
      to: recipient,
      subject: `Test email from ${s.company.name}`,
      text: built.text,
      html: built.html,
      replyTo: s.company.supportEmail || undefined,
    });

    return { success: true, messageId: info.messageId, to: recipient };
  }

  /**
   * Public form handler: instant auto-reply + admin notification.
   */
  async sendContact(payload = {}) {
    const s = this.settings();

    // Honeypot: real visitors never fill the hidden field.
    if (payload.website) return { autoReply: 'skipped', adminNotification: 'skipped' };

    const name = String(payload.name || '').trim().slice(0, 80);
    const email = String(payload.email || '').trim().toLowerCase().slice(0, 160);
    const subject = String(payload.subject || '').trim().slice(0, 160);
    const message = String(payload.message || '').trim().slice(0, 4000);
    const eventId = store.EVENT_IDS.includes(payload.topic) ? payload.topic : 'contact';

    if (name.length < 2) throw httpError('Please enter your name.', 400);
    if (!EMAIL_RE.test(email)) throw httpError('Please enter a valid email address.', 400);
    if (message.length < 5) throw httpError('Please add a little more detail to your message.', 400);

    const preset = s.automation.events[eventId] || s.automation.events.contact;
    this.assertConfigured(s);

    const transporter = this.transporter(s);
    const submission = {
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      name,
      email,
      subject,
      topic: eventId,
      eventLabel: preset.label,
      message,
    };

    const result = { autoReply: 'skipped', adminNotification: 'skipped' };
    const errors = [];

    if (s.automation.enabled && s.automation.notifyAdmin && s.admin.email) {
      try {
        const built = buildAdminNotification(s, preset, submission);
        await transporter.sendMail({
          from: store.formatFrom(s.sender),
          to: s.admin.email,
          subject: built.subject,
          text: built.text,
          html: built.html,
          replyTo: email,
        });
        result.adminNotification = 'sent';
      } catch (err) {
        result.adminNotification = 'failed';
        errors.push(`admin notification: ${err.message}`);
      }
    }

    if (s.automation.enabled && s.automation.autoReply && preset.enabled !== false) {
      try {
        const built = buildAutoReply(s, preset, submission);
        await transporter.sendMail({
          from: store.formatFrom(s.sender),
          to: email,
          subject: built.subject,
          text: built.text,
          html: built.html,
          replyTo: s.company.supportEmail || s.admin.email || undefined,
        });
        result.autoReply = 'sent';
      } catch (err) {
        result.autoReply = 'failed';
        errors.push(`auto-reply: ${err.message}`);
      }
    }

    store.addSubmission({
      ...submission,
      autoReply: result.autoReply,
      adminNotification: result.adminNotification,
      error: errors.length ? errors.join(' | ') : null,
    });

    if (result.autoReply === 'failed' && result.adminNotification !== 'sent') {
      throw httpError(`We could not send your message. ${errors[0] || ''}`.trim(), 502);
    }

    return result;
  }

  /** Rendered preview of a preset, used by the dashboard. */
  renderPreview({ event, preset, sample } = {}) {
    const s = this.settings();
    const eventId = store.EVENT_IDS.includes(event) ? event : 'contact';
    const merged = {
      ...s.automation.events[eventId],
      ...(preset && typeof preset === 'object' ? preset : {}),
    };
    const data = {
      name: 'Alex Morgan',
      email: 'alex@company.com',
      subject: 'Interested in a demo',
      message: 'We would love a walkthrough of the product for our team of 12.',
      ...(sample && typeof sample === 'object' ? sample : {}),
      eventLabel: merged.label,
      at: new Date().toISOString(),
    };
    const built = buildAutoReply(s, merged, data);
    return { success: true, html: built.html, subject: built.subject };
  }
}

/* --------------------------------------------------------- module exports */

async function sendMail(options) {
  return new MailEngine().send(options);
}

function createTransporter(options = {}) {
  return nodemailer.createTransport({
    host: options.host || process.env.SMTP_HOST || 'smtp.gmail.com',
    port: options.port || Number(process.env.SMTP_PORT || 587),
    secure: options.secure !== undefined ? options.secure : process.env.SMTP_SECURE === 'true',
    auth: {
      user: options.user || process.env.SMTP_USER,
      pass: options.pass || process.env.SMTP_PASSWORD || process.env.SMTP_PASS,
    },
  });
}

module.exports = {
  MailEngine,
  MailSender: MailEngine,
  sendMail,
  createTransporter,
  loadTemplate,
  listTemplates,
  renderTemplate,
  buildAutoReply,
  buildAdminNotification,
  buildMessage,
  escapeHtml,
  fill,
  DEFAULT_SUBJECTS,
};
