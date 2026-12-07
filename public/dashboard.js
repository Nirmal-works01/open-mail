/* Mail Engine — dashboard */
(function () {
  'use strict';

  var STORAGE_KEY = 'mailEngineApiKey';

  var state = {
    apiKey: localStorage.getItem(STORAGE_KEY) || '',
    settings: null,
    defaults: {},
    submissions: [],
    stats: {},
    event: 'contact',
    presetDirty: false,
  };

  var VIEWS = {
    overview: ['Overview', 'Submissions, auto-replies and mailbox health at a glance.'],
    sender: ['Sender mailbox', 'Connect your company mailbox and set the sender identity.'],
    autoreply: ['Auto-replies', 'Preset emails fired automatically for each form submission.'],
    compose: ['Compose', 'Send a one-off branded email from your company mailbox.'],
    activity: ['Activity', 'Every submission and exactly what was sent for it.'],
    integrate: ['Integrate', 'Point your existing forms at a single endpoint.'],
    access: ['Access', 'Protect the dashboard and inspect this environment.'],
  };

  function $(id) { return document.getElementById(id); }

  function esc(value) {
    return String(value === undefined || value === null ? '' : value).replace(
      /[&<>"']/g,
      function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
      }
    );
  }

  function formatTime(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  var toastTimer = null;

  function toast(message, type) {
    var node = $('toast');
    node.textContent = message;
    node.className = 'toast ' + (type || 'success');
    node.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { node.classList.add('hidden'); }, 3600);
  }

  function setResult(id, message, type) {
    var node = $(id);
    if (!node) return;
    if (!message) {
      node.className = 'result hidden';
      node.textContent = '';
      return;
    }
    node.textContent = message;
    node.className = 'result ' + (type || 'success');
  }

  function showLock(message) {
    var lock = $('lockScreen');
    lock.classList.remove('hidden');
    if (message) {
      var err = $('lockError');
      err.textContent = message;
      err.className = 'result error';
      err.classList.remove('hidden');
      $('lockKey').value = '';
    }
    setTimeout(function () { $('lockKey').focus(); }, 60);
  }

  function hideLock() {
    $('lockScreen').classList.add('hidden');
    var err = $('lockError');
    err.className = 'result error hidden';
    err.textContent = '';
  }

  function saveKey(value) {
    state.apiKey = value || '';
    if (state.apiKey) localStorage.setItem(STORAGE_KEY, state.apiKey);
    else localStorage.removeItem(STORAGE_KEY);
  }

  /* ---------------------------------------------------------------- api */

  async function api(path, options) {
    options = options || {};
    var headers = Object.assign({}, options.headers || {});
    if (state.apiKey) headers.Authorization = 'Bearer ' + state.apiKey;
    if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

    var response;
    try {
      response = await fetch(path, Object.assign({}, options, { headers: headers }));
    } catch (err) {
      throw new Error('Cannot reach the server. Is it still running?');
    }

    if (response.status === 401) {
      showLock('That API key is not accepted. Check MAIL_ENGINE_API_KEY in your .env file.');
      throw new Error('API key required.');
    }

    var data = {};
    try { data = await response.json(); } catch (err) { /* empty body */ }

    if (!response.ok) throw new Error(data.error || 'Request failed (' + response.status + ')');
    return data;
  }

  /* -------------------------------------------------------------- views */

  function showView(name) {
    if (!VIEWS[name]) name = 'overview';

    document.querySelectorAll('.nav-link').forEach(function (link) {
      link.classList.toggle('active', link.getAttribute('data-view') === name);
    });
    document.querySelectorAll('.view').forEach(function (view) {
      view.classList.toggle('active', view.id === 'view-' + name);
    });

    $('viewTitle').textContent = VIEWS[name][0];
    $('viewSub').textContent = VIEWS[name][1];

    if (name === 'autoreply') {
      fillPreset();
      requestPreview();
    }
    if (name === 'integrate') buildSnippets();
    if (window.innerWidth < 900) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------- loading */

  async function refreshAll() {
    var button = $('btnRefresh');
    button.classList.add('spin');
    try {
      var results = await Promise.all([
        api('/api/settings'),
        api('/api/submissions?limit=200'),
      ]);
      state.settings = results[0].settings;
      state.defaults = results[0].defaults || {};
      applySettings();
      applySubmissions(results[1]);
      hideLock();
    } catch (err) {
      if (err.message !== 'API key required.') toast(err.message, 'error');
    } finally {
      button.classList.remove('spin');
    }
  }

  async function refreshSubmissions() {
    try {
      var data = await api('/api/submissions?limit=200');
      applySubmissions(data);
      toast('Activity refreshed');
    } catch (err) {
      if (err.message !== 'API key required.') toast(err.message, 'error');
    }
  }

  function applySubmissions(payload) {
    state.submissions = Array.isArray(payload.submissions) ? payload.submissions : [];
    state.stats = payload.stats || {};
    renderRecent();
    renderActivity();
    renderStats();
  }

  /* ------------------------------------------------------------ settings */

  function applySettings() {
    var s = state.settings;
    if (!s) return;

    $('smtpHost').value = s.smtp.host || '';
    $('smtpPort').value = s.smtp.port || '';
    $('smtpSecure').value = s.smtp.secure ? 'true' : 'false';
    $('smtpUser').value = s.smtp.user || '';
    $('smtpPass').value = '';
    $('passHint').textContent = s.smtp.hasPassword
      ? 'Password saved. Leave blank to keep it.'
      : 'No password saved yet. Use an app password for Gmail and Outlook.';

    $('senderName').value = s.sender.name || '';
    $('senderEmail').value = s.sender.email || '';
    $('companyName').value = s.company.name || '';
    $('companyTagline').value = s.company.tagline || '';
    $('companyWebsite').value = s.company.website || '';
    $('supportEmail').value = s.company.supportEmail || '';
    $('brandColor').value = /^#[0-9a-fA-F]{6}$/.test(s.company.brandColor || '') ? s.company.brandColor : '#4f46e5';
    $('logoUrl').value = s.company.logoUrl || '';
    $('adminEmail').value = s.admin.email || '';
    $('adminNotify').checked = Boolean(s.automation.notifyAdmin);

    $('masterEnabled').checked = Boolean(s.automation.enabled);
    $('autoReplyEnabled').checked = Boolean(s.automation.autoReply);
    $('adminNotifyEnabled').checked = Boolean(s.automation.notifyAdmin);

    $('testRecipient').value = $('testRecipient').value || s.sender.email || '';

    $('apiKeyInput').value = '';
    $('apiKeyHint').textContent = 'Currently: ' + (s.apiKey || 'not set');
    $('openBanner').classList.toggle('hidden', s.apiKeyConfigured);

    $('composeFromCompany').textContent = s.company.name || '—';
    $('composeFromEmail').textContent = s.sender.email || '—';
    $('composeFromReply').textContent = s.company.supportEmail || '—';
    $('composeFromStatus').textContent = s.senderConfigured ? 'Ready to send' : 'Mailbox not configured';

    $('envFrom').textContent = s.sender.name ? s.sender.name + ' <' + s.sender.email + '>' : s.sender.email || '—';
    $('envAdmin').textContent = s.admin.email || '—';
    $('envHost').textContent = s.smtp.host ? s.smtp.host + ':' + s.smtp.port : '—';
    $('envUser').textContent = s.smtp.user || '—';
    $('envPass').textContent = s.smtp.hasPassword ? '•••••••• saved' : 'Not set';
    $('envKey').textContent = s.apiKey || 'Not set';

    renderBadges();
    renderChecklist();
    renderEventTabs();
    fillPreset();
    renderEventTable();
    renderStats();
    buildSnippets();
    if ($('view-autoreply').classList.contains('active')) requestPreview();
  }

  function renderBadges() {
    var s = state.settings;
    if (!s) return;
    var configured = s.senderConfigured;

    var mailbox = $('mailboxBadge');
    mailbox.className = 'badge ' + (configured ? 'ok' : 'warn');
    mailbox.innerHTML = '<span class="dot"></span>' + (configured ? 'Mailbox connected' : 'Mailbox not configured');

    var smtp = $('smtpStateBadge');
    smtp.className = 'badge ' + (configured ? 'ok' : 'warn');
    smtp.innerHTML = '<span class="dot"></span>' + (configured ? 'Connected' : 'Not configured');

    var automation = $('automationBadge');
    automation.className = 'badge ' + (s.automation.enabled && s.automation.autoReply ? 'ok' : 'off');
    automation.innerHTML = '<span class="dot"></span>' + (s.automation.enabled ? (s.automation.autoReply ? 'Active' : 'Alerts only') : 'Off');

    $('sideDot').className = 'dot ' + (configured ? 'ok' : 'bad');
    $('sideStatus').textContent = configured ? s.sender.email : 'Mailbox not configured';

    $('passHint').textContent = s.smtp.hasPassword
      ? 'Password saved. Leave blank to keep it.'
      : 'No password saved yet. Use an app password for Gmail and Outlook.';
  }

  function renderChecklist() {
    var s = state.settings;
    if (!s) return;
    var done = {
      sender: Boolean(s.senderConfigured),
      auto: Boolean(s.automation.enabled && s.automation.autoReply),
      admin: Boolean(s.admin.email && s.automation.notifyAdmin),
    };
    var count = 0;

    var labels = { sender: 'Configure', auto: 'Edit presets', admin: 'Add email' };

    document.querySelectorAll('#checklist li').forEach(function (item) {
      var step = item.getAttribute('data-step');
      var complete = Boolean(done[step]);
      if (complete) count += 1;
      item.classList.toggle('done', complete);
      var action = item.querySelector('.link-btn');
      if (action) action.textContent = complete ? 'Edit' : labels[step];
    });

    $('setupProgress').textContent = count + ' / 3';
  }

  function renderStats() {
    var stats = state.stats || {};
    var s = state.settings || {};

    $('statTotal').textContent = stats.total || 0;
    $('statToday').textContent = stats.today || 0;
    $('statAutoReplies').textContent = stats.autoReplies || 0;
    $('statAutoFoot').textContent = stats.failed
      ? stats.failed + ' failed — check Activity'
      : 'Delivered automatically';
    $('statMailbox').textContent = s.senderConfigured ? s.sender.email : 'Not configured';
    $('statMailboxFoot').textContent = s.senderConfigured
      ? 'Sending via ' + (s.smtp.host || 'SMTP')
      : 'Add SMTP details to start sending';
  }

  /* -------------------------------------------------------------- tables */

  function statusPill(value) {
    var status = value || 'skipped';
    var title = '';
    if (status === 'failed') title = 'Delivery failed';
    return '<span class="status ' + esc(status) + '" title="' + title + '">' + esc(status) + '</span>';
  }

  function renderRecent() {
    var body = $('recentBody');
    var empty = $('recentEmpty');
    var rows = state.submissions.slice(0, 5);

    if (!rows.length) {
      body.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    body.innerHTML = rows
      .map(function (row) {
        return (
          '<tr>' +
          '<td class="nowrap muted">' + esc(formatTime(row.at)) + '</td>' +
          '<td class="visitor"><strong>' + esc(row.name) + '</strong><small>' + esc(row.email) + '</small></td>' +
          '<td>' + esc(row.eventLabel || row.topic) + '</td>' +
          '<td>' + statusPill(row.autoReply) + '</td>' +
          '</tr>'
        );
      })
      .join('');
  }

  function renderActivity() {
    var body = $('activityBody');
    var empty = $('activityEmpty');

    if (!state.submissions.length) {
      body.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    body.innerHTML = state.submissions
      .map(function (row) {
        var subject = row.subject ? '<small>' + esc(row.subject) + '</small>' : '';
        var failedNote = row.error
          ? '<small title="' + esc(row.error) + '">' + esc(String(row.error).split('|')[0].trim()) + '</small>'
          : '';
        return (
          '<tr>' +
          '<td class="nowrap muted">' + esc(formatTime(row.at)) + '</td>' +
          '<td class="visitor"><strong>' + esc(row.name) + '</strong><small>' + esc(row.email) + '</small></td>' +
          '<td>' + esc(row.eventLabel || row.topic) + subject + '</td>' +
          '<td>' + statusPill(row.autoReply) + failedNote + '</td>' +
          '<td>' + statusPill(row.adminNotification) + '</td>' +
          '</tr>'
        );
      })
      .join('');
  }

  /* -------------------------------------------------------------- presets */

  function eventIds() {
    if (state.settings && Array.isArray(state.settings.events)) {
      return state.settings.events.map(function (event) { return event.id; });
    }
    return Object.keys((state.settings && state.settings.automation.events) || {});
  }

  function renderEventTabs() {
    var wrap = $('eventTabs');
    if (!state.settings || !wrap) return;
    if (eventIds().indexOf(state.event) === -1) state.event = eventIds()[0];

    wrap.innerHTML = '';
    eventIds().forEach(function (id) {
      var preset = state.settings.automation.events[id];
      if (!preset) return;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'event-tab' + (id === state.event ? ' active' : '') + (preset.enabled ? '' : ' off');
      button.setAttribute('role', 'tab');
      button.innerHTML = '<span class="tab-dot"></span>' + esc(preset.label);
      button.addEventListener('click', function () { selectEvent(id); });
      wrap.appendChild(button);
    });
  }

  function selectEvent(id) {
    if (state.presetDirty) {
      toast('Save or reset your edits before switching request type.', 'error');
      return;
    }
    state.event = id;
    state.presetDirty = false;
    renderEventTabs();
    fillPreset();
    requestPreview();
  }

  function fillPreset() {
    if (!state.settings) return;
    var preset = state.settings.automation.events[state.event];
    if (!preset) return;

    $('presetSubject').value = preset.subject || '';
    $('presetHeading').value = preset.heading || '';
    $('presetIntro').value = preset.intro || '';
    $('presetBody').value = preset.body || '';
    $('presetCtaLabel').value = preset.ctaLabel || '';
    $('presetCtaUrl').value = preset.ctaUrl || '';
    $('eventEnabled').checked = preset.enabled !== false;

    var pill = $('eventEnabledPill');
    pill.textContent = preset.enabled !== false ? 'Active' : 'Paused';
    pill.style.background = preset.enabled !== false ? '' : '#fef2f2';
    pill.style.color = preset.enabled !== false ? '' : '#b91c1c';

    state.presetDirty = false;
    setResult('presetStatus', '');
  }

  function presetFromFields() {
    return {
      enabled: $('eventEnabled').checked,
      subject: $('presetSubject').value,
      heading: $('presetHeading').value,
      intro: $('presetIntro').value,
      body: $('presetBody').value,
      ctaLabel: $('presetCtaLabel').value,
      ctaUrl: $('presetCtaUrl').value,
    };
  }

  var previewTimer = null;

  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(requestPreview, 450);
  }

  async function requestPreview() {
    if (!state.settings) return;
    var frame = $('replyPreview');
    try {
      var data = await api('/api/preview', {
        method: 'POST',
        body: JSON.stringify({ event: state.event, preset: presetFromFields() }),
      });
      if (data.html) frame.srcdoc = data.html;
      $('previewFoot').textContent = 'Rendered with sample data · subject: ' + (data.subject || '—');
    } catch (err) {
      if (err.message === 'API key required.') return;
      frame.srcdoc =
        '<div style="font-family:-apple-system,sans-serif;padding:24px;color:#b91c1c;font-size:14px;">' +
        'Preview unavailable: ' + esc(err.message) + '</div>';
    }
  }

  async function saveAutomation(includeEvent) {
    var payload = {
      automation: {
        enabled: $('masterEnabled').checked,
        autoReply: $('autoReplyEnabled').checked,
        notifyAdmin: $('adminNotifyEnabled').checked,
        events: {},
      },
    };
    if (includeEvent) payload.automation.events[state.event] = presetFromFields();

    var data = await api('/api/settings', { method: 'POST', body: JSON.stringify(payload) });
    state.settings = data.settings;
    state.presetDirty = false;
    renderBadges();
    renderChecklist();
    renderEventTabs();
    renderStats();
    return data;
  }

  /* ------------------------------------------------------------ snippets */

  function buildSnippets() {
    var origin = window.location.origin;
    var endpoint = origin + '/api/contact';
    $('endpointUrl').textContent = endpoint;

    $('formSnippet').textContent =
      '<form action="' + endpoint + '" method="POST">\n' +
      '  <input name="name" placeholder="Your name" required />\n' +
      '  <input name="email" type="email" placeholder="Your email" required />\n' +
      '  <select name="topic">\n' +
      '    <option value="demo">Demo request</option>\n' +
      '    <option value="contact">General contact</option>\n' +
      '    <option value="pricing">Pricing question</option>\n' +
      '    <option value="support">Support request</option>\n' +
      '  </select>\n' +
      '  <input name="subject" placeholder="Subject" />\n' +
      '  <textarea name="message" rows="4" required></textarea>\n' +
      '  <button type="submit">Send request</button>\n' +
      '</form>';

    $('jsSnippet').textContent =
      "await fetch('" + endpoint + "', {\n" +
      "  method: 'POST',\n" +
      "  headers: { 'Content-Type': 'application/json' },\n" +
      '  body: JSON.stringify({\n' +
      '    name: form.name,\n' +
      '    email: form.email,\n' +
      "    topic: 'demo',\n" +
      '    subject: form.subject,\n' +
      '    message: form.message\n' +
      '  })\n' +
      '});';

    $('curlSnippet').textContent =
      'curl -X POST ' + endpoint + ' \\\n' +
      '  -H "Content-Type: application/json" \\\n' +
      '  -d \'{"name":"Alex","email":"alex@company.com","topic":"demo","message":"Please show me around"}\'';
  }

  function renderEventTable() {
    var body = $('eventTableBody');
    if (!body || !state.settings) return;
    var automation = state.settings.automation;

    body.innerHTML = eventIds()
      .map(function (id) {
        var preset = automation.events[id];
        var active = automation.enabled && automation.autoReply && preset.enabled !== false;
        return (
          '<tr>' +
          '<td><code>' + esc(id) + '</code></td>' +
          '<td>' + esc(preset.label) + '</td>' +
          '<td><span class="status ' + (active ? 'sent' : 'skipped') + '">' + (active ? 'On' : 'Off') + '</span></td>' +
          '</tr>'
        );
      })
      .join('');
  }

  /* -------------------------------------------------------------- actions */

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    var area = document.createElement('textarea');
    area.value = text;
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); } catch (err) { /* ignore */ }
    document.body.removeChild(area);
    return Promise.resolve();
  }

  function wire() {
    document.querySelectorAll('.nav-link').forEach(function (link) {
      link.addEventListener('click', function () { showView(link.getAttribute('data-view')); });
    });

    document.querySelectorAll('[data-goto]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        showView(link.getAttribute('data-goto'));
      });
    });

    document.querySelectorAll('[data-copy]').forEach(function (button) {
      button.addEventListener('click', function () {
        var target = $(button.getAttribute('data-copy'));
        if (!target) return;
        copyText(target.textContent).then(function () {
          var label = button.textContent;
          button.textContent = 'Copied';
          setTimeout(function () { button.textContent = label; }, 1500);
        });
      });
    });

    $('btnRefresh').addEventListener('click', refreshAll);

    document.querySelectorAll('[data-action]').forEach(function (button) {
      button.addEventListener('click', function () {
        var action = button.getAttribute('data-action');
        if (action === 'test-email') {
          showView('sender');
          setTimeout(function () { $('testRecipient').focus(); }, 120);
          toast('Enter an address below and click Send test.');
        }
        if (action === 'preview') showView('autoreply');
        if (action === 'compose') {
          showView('compose');
          setTimeout(function () { $('composeTo').focus(); }, 120);
        }
        if (action === 'embed') {
          copyText($('formSnippet').textContent).then(function () { toast('Embed code copied to clipboard.'); });
        }
      });
    });

    // Sender form
    $('senderForm').addEventListener('submit', async function (event) {
      event.preventDefault();
      var button = event.target.querySelector('button[type="submit"]');
      button.disabled = true;
      button.textContent = 'Saving…';
      setResult('senderStatus', '');

      var payload = {
        smtp: {
          host: $('smtpHost').value.trim(),
          port: Number($('smtpPort').value) || 587,
          secure: $('smtpSecure').value === 'true',
          user: $('smtpUser').value.trim(),
          pass: $('smtpPass').value,
        },
        sender: { name: $('senderName').value.trim(), email: $('senderEmail').value.trim() },
        company: {
          name: $('companyName').value.trim(),
          tagline: $('companyTagline').value.trim(),
          website: $('companyWebsite').value.trim(),
          supportEmail: $('supportEmail').value.trim(),
          brandColor: $('brandColor').value,
          logoUrl: $('logoUrl').value.trim(),
        },
        admin: { email: $('adminEmail').value.trim() },
        automation: { notifyAdmin: $('adminNotify').checked },
      };

      try {
        var data = await api('/api/settings', { method: 'POST', body: JSON.stringify(payload) });
        state.settings = data.settings;
        applySettings();
        setResult(
          'senderStatus',
          data.settings.senderConfigured
            ? 'Saved. Mail will be sent from ' + data.settings.sender.email + '.'
            : 'Saved — add SMTP host, username and password to finish setup.',
          'success'
        );
        toast('Settings saved');
      } catch (err) {
        if (err.message !== 'API key required.') {
          setResult('senderStatus', err.message, 'error');
          toast(err.message, 'error');
        }
      } finally {
        button.disabled = false;
        button.textContent = 'Save changes';
      }
    });

    $('btnRevealPass').addEventListener('click', function () {
      var input = $('smtpPass');
      var showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      $('btnRevealPass').textContent = showing ? 'Show' : 'Hide';
    });

    $('btnTestConnection').addEventListener('click', async function () {
      var button = $('btnTestConnection');
      button.disabled = true;
      button.textContent = 'Testing…';
      setResult('senderStatus', '');
      try {
        var data = await api('/api/test-connection', { method: 'POST', body: '{}' });
        setResult('senderStatus', data.message || 'Connection successful.', 'success');
        toast('Mailbox connection works');
      } catch (err) {
        if (err.message !== 'API key required.') {
          setResult('senderStatus', err.message + ' (save changes first if you just edited the fields)', 'error');
        }
      } finally {
        button.disabled = false;
        button.textContent = 'Test connection';
      }
    });

    $('btnSendTest').addEventListener('click', async function () {
      var button = $('btnSendTest');
      button.disabled = true;
      button.textContent = 'Sending…';
      setResult('testResult', '');
      try {
        var data = await api('/api/test-email', {
          method: 'POST',
          body: JSON.stringify({ to: $('testRecipient').value.trim() }),
        });
        setResult('testResult', data.message || 'Test email sent.', 'success');
        toast('Test email sent');
      } catch (err) {
        if (err.message !== 'API key required.') setResult('testResult', err.message, 'error');
      } finally {
        button.disabled = false;
        button.textContent = 'Send test';
      }
    });

    // Automation
    $('btnSaveAutomation').addEventListener('click', async function () {
      var button = $('btnSaveAutomation');
      button.disabled = true;
      button.textContent = 'Saving…';
      try {
        await saveAutomation(false);
        toast('Automation saved');
      } catch (err) {
        if (err.message !== 'API key required.') toast(err.message, 'error');
      } finally {
        button.disabled = false;
        button.textContent = 'Save automation';
      }
    });

    $('btnSavePreset').addEventListener('click', async function () {
      var button = $('btnSavePreset');
      button.disabled = true;
      button.textContent = 'Saving…';
      setResult('presetStatus', '');
      try {
        await saveAutomation(true);
        fillPreset();
        setResult('presetStatus', 'Saved. New submissions will use this email.', 'success');
        toast('Auto-reply saved');
        requestPreview();
      } catch (err) {
        if (err.message !== 'API key required.') {
          setResult('presetStatus', err.message, 'error');
          toast(err.message, 'error');
        }
      } finally {
        button.disabled = false;
        button.textContent = 'Save auto-reply settings';
      }
    });

    $('btnResetPreset').addEventListener('click', function () {
      var defaults = state.defaults[state.event];
      if (!defaults) {
        toast('No default available for this request type.', 'error');
        return;
      }
      $('presetSubject').value = defaults.subject;
      $('presetHeading').value = defaults.heading;
      $('presetIntro').value = defaults.intro;
      $('presetBody').value = defaults.body;
      $('presetCtaLabel').value = defaults.ctaLabel;
      $('presetCtaUrl').value = defaults.ctaUrl;
      $('eventEnabled').checked = true;
      state.presetDirty = true;
      requestPreview();
      toast('Default copy restored — save to apply.');
    });

    ['presetSubject', 'presetHeading', 'presetIntro', 'presetBody', 'presetCtaLabel', 'presetCtaUrl', 'eventEnabled'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        state.presetDirty = true;
        schedulePreview();
      });
      $(id).addEventListener('change', function () {
        state.presetDirty = true;
        schedulePreview();
      });
    });

    $('btnRefreshPreview').addEventListener('click', requestPreview);

    // Compose
    $('composeForm').addEventListener('submit', async function (event) {
      event.preventDefault();
      var button = $('btnSendCompose');
      button.disabled = true;
      button.textContent = 'Sending…';
      setResult('composeResult', '');
      try {
        var data = await api('/api/send-mail', {
          method: 'POST',
          body: JSON.stringify({
            to: $('composeTo').value.trim(),
            subject: $('composeSubject').value.trim(),
            heading: $('composeHeading').value.trim(),
            message: $('composeMessage').value,
          }),
        });
        setResult('composeResult', 'Sent to ' + $('composeTo').value.trim() + '. Message ID: ' + (data.messageId || '—'), 'success');
        toast('Email sent');
        $('composeMessage').value = '';
      } catch (err) {
        if (err.message !== 'API key required.') {
          setResult('composeResult', err.message, 'error');
          toast(err.message, 'error');
        }
      } finally {
        button.disabled = false;
        button.textContent = 'Send email';
      }
    });

    // Activity
    $('btnRefreshActivity').addEventListener('click', refreshSubmissions);

    $('btnClearActivity').addEventListener('click', async function () {
      if (!state.submissions.length) {
        toast('There is nothing to clear.', 'error');
        return;
      }
      if (!window.confirm('Clear the submission history on this server? This cannot be undone.')) return;
      try {
        await api('/api/submissions', { method: 'DELETE' });
        applySubmissions({ submissions: [], stats: {} });
        toast('Activity cleared');
      } catch (err) {
        if (err.message !== 'API key required.') toast(err.message, 'error');
      }
    });

    // Access
    $('btnGenerateKey').addEventListener('click', function () {
      var bytes = crypto.getRandomValues(new Uint8Array(24));
      var key = 'sk_live_' + Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
      $('apiKeyInput').value = key;
      toast('Key generated — save it to apply.');
    });

    $('btnSaveKey').addEventListener('click', async function () {
      var key = $('apiKeyInput').value.trim();
      if (key.length < 8) {
        setResult('keyResult', 'Use at least 8 characters, or click Generate.', 'error');
        return;
      }
      try {
        var data = await api('/api/settings', { method: 'POST', body: JSON.stringify({ apiKey: key }) });
        saveKey(key);
        state.settings = data.settings;
        applySettings();
        setResult('keyResult', 'Key saved. It is now required to open this dashboard — store it safely.', 'success');
        toast('API key updated');
      } catch (err) {
        if (err.message !== 'API key required.') setResult('keyResult', err.message, 'error');
      }
    });

    $('btnLock').addEventListener('click', function () {
      saveKey('');
      $('apiKeyInput').value = '';
      showLock('Dashboard locked. Enter your API key to continue.');
    });

    $('lockForm').addEventListener('submit', function (event) {
      event.preventDefault();
      var value = $('lockKey').value.trim();
      if (!value) return;
      saveKey(value);
      hideLock();
      refreshAll();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    wire();
    showView('overview');
    refreshAll();
  });
})();
