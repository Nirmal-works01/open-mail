require('dotenv').config();
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const TEMPLATES_DIR = path.join(__dirname, '..', 'templates');

const DEFAULT_SUBJECTS = {
  otp: 'Your One-Time Password (OTP)',
  'thank-you': 'Thank You',
  welcome: 'Welcome',
  notification: 'New Notification',
};

/**
 * MailSender - Free & open source email sending module.
 * Developers can import this into their own projects:
 *   const { MailSender, sendMail, createTransporter } = require('./src/mailer');
 */

function loadTemplate(name) {
  const templatePath = path.join(TEMPLATES_DIR, `${name}.html`);
  if (fs.existsSync(templatePath)) {
    return fs.readFileSync(templatePath, 'utf8');
  }
  return null;
}

function listTemplates() {
  if (!fs.existsSync(TEMPLATES_DIR)) return [];
  return fs.readdirSync(TEMPLATES_DIR)
    .filter(f => f.endsWith('.html'))
    .map(f => f.replace('.html', ''));
}

function renderTemplate(template, data = {}) {
  let html = template;
  for (const [key, value] of Object.entries(data)) {
    html = html.replace(new RegExp(`{{\\s*${key}\\s*}}`, 'g'), String(value));
  }
  return html;
}

function createTransporter(options = {}) {
  return nodemailer.createTransport({
    host: options.host || process.env.SMTP_HOST || 'smtp.gmail.com',
    port: options.port || parseInt(process.env.SMTP_PORT) || 587,
    secure: options.secure !== undefined ? options.secure : process.env.SMTP_SECURE === 'true',
    auth: {
      user: options.user || process.env.SMTP_USER,
      pass: options.pass || process.env.SMTP_PASS,
    },
  });
}

class MailSender {
  constructor(options = {}) {
    this.from = options.from || process.env.SMTP_FROM || `"Mail Sender" <${process.env.SMTP_USER}>`;
    this.adminEmail = options.adminEmail || process.env.ADMIN_EMAIL || process.env.SMTP_USER;
    this.setSmtpConfig(options);
  }

  setSmtpConfig(options = {}) {
    const host = options.host || process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = options.port || parseInt(process.env.SMTP_PORT) || 587;
    const secure = options.secure !== undefined ? options.secure : process.env.SMTP_SECURE === 'true';
    const user = options.user || process.env.SMTP_USER;
    const pass = options.pass || process.env.SMTP_PASS;
    this.from = options.from || process.env.SMTP_FROM || `"Mail Sender" <${user}>`;
    this.adminEmail = options.adminEmail || process.env.ADMIN_EMAIL || process.env.SMTP_USER;
    this.transporter = nodemailer.createTransport({ host, port, secure, auth: { user, pass } });
    return { host, port, secure, user, from: this.from, adminEmail: this.adminEmail };
  }

  getConfig() {
    return {
      host: this.transporter.options.host,
      port: this.transporter.options.port,
      secure: this.transporter.options.secure,
      user: this.transporter.options.auth && this.transporter.options.auth.user,
      from: this.from,
      adminEmail: this.adminEmail,
    };
  }

  async send({ to, subject, text, html, template, templateData, from, topic }) {
    if (!to) throw new Error('Recipient email (to) is required');

    let finalHtml = html;
    let finalSubject = subject || (topic && DEFAULT_SUBJECTS[topic]) || 'New Message';
    let data = templateData || {};

    if (template) {
      const templateContent = loadTemplate(template);
      if (!templateContent) throw new Error(`Template '${template}' not found`);
      finalHtml = renderTemplate(templateContent, data);
      if (!finalSubject && data.subject) {
        finalSubject = data.subject;
      }
    }

    if (!finalHtml && !text) {
      throw new Error('Either html, text, or template is required');
    }

    const info = await this.transporter.sendMail({
      from: from || this.from,
      to,
      subject: finalSubject,
      text: text || '',
      html: finalHtml || undefined,
    });

    return {
      success: true,
      messageId: info.messageId,
      accepted: info.accepted,
      rejected: info.rejected,
    };
  }

  async sendTopic({ to, topic, data = {}, from }) {
    if (!to) throw new Error('Recipient email (to) is required');
    if (!topic) throw new Error('Topic is required');

    const templateMap = {
      otp: 'otp',
      'thank-you': 'thank-you',
      welcome: 'welcome',
      notification: 'notification',
    };

    const template = templateMap[topic];
    if (!template) throw new Error(`Unknown topic '${topic}'`);

    const subject = data.subject || DEFAULT_SUBJECTS[topic] || 'New Message';
    return this.send({ to, subject, template, templateData: data, from });
  }

  async sendOTP({ to, code, purpose = 'verification', from, expiresIn = '10 minutes' }) {
    if (!to) throw new Error('Recipient email (to) is required');
    if (!code) throw new Error('OTP code is required');
    return this.sendTopic({
      to,
      topic: 'otp',
      data: { code, purpose, expiresIn, year: new Date().getFullYear() },
      from,
    });
  }

  async sendThankYou({ to, name, from, message = 'Thank you for reaching out to us.' }) {
    if (!to) throw new Error('Recipient email (to) is required');
    return this.sendTopic({
      to,
      topic: 'thank-you',
      data: { name, message, date: new Date().toLocaleDateString(), year: new Date().getFullYear() },
      from,
    });
  }

  async sendContact({ name, email, subject, message, adminEmail, topic }) {
    if (!name || !email || !message) {
      throw new Error('Name, email, and message are required');
    }

    const toAdmin = adminEmail || this.adminEmail;

    const adminHtml = renderTemplate(loadTemplate('notification'), {
      name, email, subject: subject || 'No Subject', message,
      topic: topic || 'general',
      date: new Date().toLocaleString(), year: new Date().getFullYear(),
    });

    const userHtml = renderTemplate(loadTemplate('welcome'), {
      name, date: new Date().toLocaleDateString(), year: new Date().getFullYear(),
    });

    await this.transporter.sendMail({
      from: this.from,
      to: toAdmin,
      subject: `[Contact Form] ${subject || 'New Submission'} - from ${name}`,
      html: adminHtml,
    });

    await this.transporter.sendMail({
      from: this.from,
      to: email,
      subject: subject || 'Thank you for contacting us',
      html: userHtml,
    });

    return { success: true, message: 'Contact emails sent' };
  }
}

/**
 * Standalone sendMail function for quick use.
 */
async function sendMail(options) {
  const sender = new MailSender();
  return sender.send(options);
}

module.exports = {
  MailSender,
  sendMail,
  createTransporter,
  loadTemplate,
  renderTemplate,
  listTemplates,
  DEFAULT_SUBJECTS,
};
