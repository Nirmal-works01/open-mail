const API_BASE = '';
let smtpConfig = {};

function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('section-' + id).classList.add('active');
  const item = document.querySelector('[data-section="' + id + '"]');
  if (item) item.classList.add('active');
}

function toast(message, type = 'success') {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.className = 'toast ' + type;
  el.classList.remove('hidden');
  setTimeout(() => el.classList.add('hidden'), 3000);
}

function setResult(elId, message, type) {
  const el = document.getElementById(elId);
  el.textContent = message;
  el.className = 'result-box ' + (type || 'success');
  el.classList.remove('hidden');
}

async function loadTemplates() {
  try {
    const res = await fetch(API_BASE + '/api/templates');
    const data = await res.json();
    const select = document.getElementById('sendTemplate');
    const tbody = document.querySelector('#templatesTable tbody');
    select.innerHTML = '<option value="">None (custom HTML)</option>';
    tbody.innerHTML = '';
    (data.templates || []).forEach(t => {
      select.innerHTML += '<option value="' + t + '">' + t + '</option>';
      tbody.innerHTML += '<tr><td>' + t + '</td><td><button class="btn btn-outline" style="padding:0.25rem 0.5rem;font-size:0.8rem">Preview</button></td></tr>';
    });
    document.getElementById('statTemplates').textContent = (data.templates || []).length;
    if (data.subjects) {
      document.getElementById('sendSubject').placeholder = '';
    }
  } catch (e) {
    toast('Failed to load templates', 'error');
  }
}

// Load current SMTP config from server
async function loadSmtpConfig() {
  try {
    const res = await fetch(API_BASE + '/api/smtp-config');
    const data = await res.json();
    if (data.success && data.config) {
      const c = data.config;
      document.getElementById('smtpHost').value = c.host || '';
      document.getElementById('smtpPort').value = c.port || '';
      document.getElementById('smtpUser').value = c.user || '';
      document.getElementById('smtpFrom').value = (c.from || '').replace(/^.*<(.*)>$/, '$1') || '';
      document.getElementById('smtpFromName').value = (c.from || '').replace(/^"(.*)" <.*>$/, '$1') || '';
      document.getElementById('adminEmail').value = c.adminEmail || '';
      document.getElementById('smtpSecure').checked = c.secure === true;
      smtpConfig = c;
      setResult('smtpResult', 'SMTP config loaded from server: ' + (c.user || '(none)') , 'success');
      document.getElementById('statSmtp').textContent = c.user ? 'Configured' : 'Not configured';
      document.getElementById('statSmtp').style.color = c.user ? 'var(--success)' : 'var(--warning)';
      toast('SMTP config loaded');
    }
  } catch (e) {
    toast('Failed to load SMTP config', 'error');
  }
}

document.getElementById('btnLoadSmtp').addEventListener('click', loadSmtpConfig);

document.getElementById('smtpForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Saving...';
  const payload = {
    host: document.getElementById('smtpHost').value,
    port: parseInt(document.getElementById('smtpPort').value) || 587,
    secure: document.getElementById('smtpSecure').checked,
    user: document.getElementById('smtpUser').value,
    pass: document.getElementById('smtpPass').value,
    from: '"' + (document.getElementById('smtpFromName').value || 'Mail Sender') + '" <' + document.getElementById('smtpFrom').value + '>',
    adminEmail: document.getElementById('adminEmail').value,
  };
  smtpConfig = payload;
  try {
    const res = await fetch(API_BASE + '/api/smtp-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.success) {
      document.getElementById('statSmtp').textContent = 'Configured';
      document.getElementById('statSmtp').style.color = 'var(--success)';
      setResult('smtpResult', 'SMTP config saved & applied: ' + payload.user, 'success');
      toast('SMTP config saved. All mail now sends from ' + payload.user);
    } else {
      throw new Error(data.error || 'Save failed');
    }
  } catch (err) {
    setResult('smtpResult', err.message, 'error');
    document.getElementById('statSmtp').textContent = 'Error';
    document.getElementById('statSmtp').style.color = 'var(--error)';
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save & Apply SMTP Config';
  }
});

// Topic dropdown: auto-fill subject/template
const topicDefaults = {
  otp: { subject: 'Your One-Time Password (OTP)', template: 'otp', data: { code: '123456', purpose: 'account verification', expiresIn: '10 minutes' } },
  'thank-you': { subject: 'Thank You', template: 'thank-you', data: { name: '', message: 'Thank you for reaching out to us.' } },
  welcome: { subject: 'Welcome', template: 'welcome', data: { name: '' } },
  notification: { subject: 'New Notification', template: 'notification', data: { name: '', email: '', subject: '', message: '', date: '' } },
};

document.getElementById('sendTopic').addEventListener('change', (e) => {
  const topic = e.target.value;
  const def = topicDefaults[topic];
  const dataGroup = document.getElementById('templateDataGroup');
  if (def) {
    document.getElementById('sendSubject').value = def.subject;
    document.getElementById('sendTemplate').value = def.template;
    document.getElementById('sendHtml').value = '';
    dataGroup.style.display = 'block';
    document.getElementById('templateData').value = JSON.stringify(def.data, null, 2);
  } else {
    document.getElementById('sendSubject').value = '';
    document.getElementById('sendTemplate').value = '';
    dataGroup.style.display = 'none';
  }
});

document.getElementById('sendTemplate').addEventListener('change', (e) => {
  const dataGroup = document.getElementById('templateDataGroup');
  dataGroup.style.display = e.target.value ? 'block' : 'none';
});

document.getElementById('sendForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = 'Sending...';
  const topic = document.getElementById('sendTopic').value;
  let body;
  if (topic) {
    body = {
      to: document.getElementById('sendTo').value,
      topic: topic,
      data: {},
      from: smtpConfig.from || undefined,
    };
    try {
      body.data = document.getElementById('templateData').value ? JSON.parse(document.getElementById('templateData').value) : {};
    } catch (err) {
      toast('Invalid template data JSON', 'error');
      btn.disabled = false;
      btn.textContent = 'Send Email';
      return;
    }
    if (document.getElementById('sendSubject').value) {
      body.data.subject = document.getElementById('sendSubject').value;
    }
  } else {
    body = {
      to: document.getElementById('sendTo').value,
      subject: document.getElementById('sendSubject').value,
      html: document.getElementById('sendHtml').value || undefined,
      text: document.getElementById('sendText').value || undefined,
      from: smtpConfig.from || undefined,
    };
    const template = document.getElementById('sendTemplate').value;
    if (template) {
      body.template = template;
      body.templateData = {};
    }
  }
  const endpoint = topic ? '/api/send-topic' : '/api/send-mail';
  try {
    const res = await fetch(API_BASE + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data.success) {
      document.getElementById('statEmails').textContent = (parseInt(document.getElementById('statEmails').textContent) || 0) + 1;
      setResult('sendResult', 'Sent! Message ID: ' + (data.messageId || '-'), 'success');
      toast('Email sent successfully!');
    } else {
      throw new Error(data.error || 'Send failed');
    }
  } catch (err) {
    setResult('sendResult', err.message, 'error');
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send Email';
  }
});

document.getElementById('btnTest').addEventListener('click', () => showSection('send'));

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => showSection(item.getAttribute('data-section')));
});

// Init
loadTemplates();
loadSmtpConfig();
setInterval(loadTemplates, 30000);
