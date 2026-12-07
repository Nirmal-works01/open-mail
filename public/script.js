/* Mail Engine — public site */
(function () {
  'use strict';

  var FALLBACK_EVENTS = [
    { id: 'contact', label: 'General contact' },
    { id: 'demo', label: 'Demo request' },
    { id: 'pricing', label: 'Pricing question' },
    { id: 'support', label: 'Support request' },
  ];

  var state = { config: null, events: FALLBACK_EVENTS };

  var form = document.getElementById('demoForm');
  var statusEl = document.getElementById('demoStatus');
  var successEl = document.getElementById('demoSuccess');
  var submitBtn = document.getElementById('demoSubmit');
  var topicSelect = document.getElementById('topic');
  var nameInput = document.getElementById('name');
  var emailInput = document.getElementById('email');
  var messageInput = document.getElementById('message');

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ------------------------------------------------------------- config */

  function brandValue(value) {
    return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? value : '#4f46e5';
  }

  function applyConfig(config) {
    state.config = config;
    state.events = Array.isArray(config.events) && config.events.length ? config.events : FALLBACK_EVENTS;

    var brand = brandValue(config.company && config.company.brandColor);
    document.documentElement.style.setProperty('--brand', brand);

    var company = (config.company && config.company.name) || 'Your company';
    var mock = document.getElementById('mockCompany');
    var previewCompany = document.getElementById('previewCompany');
    var previewSign = document.getElementById('previewSign');
    if (mock) mock.textContent = company;
    if (previewCompany) previewCompany.textContent = company;
    if (previewSign) previewSign.textContent = '— The ' + company + ' team';

    var support = config.company && config.company.supportEmail;
    var footerSupport = document.getElementById('footerSupport');
    if (footerSupport && support) {
      footerSupport.innerHTML = '';
      var link = document.createElement('a');
      link.href = 'mailto:' + support;
      link.textContent = support;
      link.style.color = 'inherit';
      footerSupport.appendChild(link);
    }

    topicSelect.innerHTML = '';
    state.events.forEach(function (event) {
      var option = document.createElement('option');
      option.value = event.id;
      option.textContent = event.label;
      topicSelect.appendChild(option);
    });
    var demoOption = state.events.filter(function (event) { return event.id === 'demo'; })[0];
    topicSelect.value = demoOption ? 'demo' : state.events[0].id;

    if (!config.senderConfigured) {
      var notice = document.getElementById('setupNotice');
      notice.innerHTML = '';
      notice.appendChild(document.createTextNode('This demo is not connected yet — the site owner still needs to add a company mailbox. '));
      var dash = document.createElement('a');
      dash.href = '/dashboard';
      dash.textContent = 'Open the dashboard →';
      notice.appendChild(dash);
      notice.classList.remove('hidden');
    }

    var endpoint = document.getElementById('endpointUrl');
    if (endpoint) endpoint.textContent = window.location.origin + '/api/contact';

    var snippet = document.getElementById('snippet');
    if (snippet) {
      snippet.textContent = snippet.textContent.replace('https://your-domain.com', window.location.origin);
    }
    var curl = document.getElementById('curlSnippet');
    if (curl) {
      curl.textContent = curl.textContent.replace(/https:\/\/your-domain\.com/g, window.location.origin);
    }

    renderPreview();
  }

  function currentEvent() {
    var id = topicSelect.value;
    return state.events.filter(function (event) { return event.id === id; })[0] || state.events[0];
  }

  function fillPlaceholders(text, name) {
    return String(text || '').replace(/\{\{\s*([\w.]+)\s*\}\}/g, function (_match, key) {
      if (key === 'name') return name;
      if (key === 'company') return (state.config && state.config.company && state.config.company.name) || '';
      return '';
    });
  }

  function renderPreview() {
    var event = currentEvent();
    if (!event) return;
    var preview = event.preview || {};
    var name = (nameInput.value || '').trim() || 'there';

    var hello = document.querySelector('.preview-hello');
    if (hello) hello.textContent = 'Hi ' + name + ',';

    var body = document.getElementById('previewIntro');
    var intro = fillPlaceholders(preview.intro, name);
    if (body && intro) body.textContent = intro;

    var previewSubject = document.getElementById('previewSubject');
    if (previewSubject) {
      previewSubject.textContent = fillPlaceholders(preview.heading, name) || 'We received your message';
    }

    var button = document.getElementById('previewButton');
    if (button) {
      var label = fillPlaceholders(preview.ctaLabel, name);
      button.textContent = label || 'Visit our website';
      button.style.display = label ? 'inline-block' : 'none';
    }
  }

  /* --------------------------------------------------------------- form */

  function setStatus(text, type) {
    statusEl.textContent = text;
    statusEl.className = 'form-status ' + type;
    statusEl.classList.remove('hidden');
  }

  function clearStatus() {
    statusEl.classList.add('hidden');
    statusEl.textContent = '';
  }

  function markInvalid(input, invalid) {
    input.classList.toggle('invalid', invalid);
  }

  function validate(payload) {
    var firstInvalid = null;

    if (payload.name.length < 2) {
      markInvalid(nameInput, true);
      firstInvalid = firstInvalid || nameInput;
    } else {
      markInvalid(nameInput, false);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)) {
      markInvalid(emailInput, true);
      firstInvalid = firstInvalid || emailInput;
    } else {
      markInvalid(emailInput, false);
    }

    if (payload.message.length < 5) {
      markInvalid(messageInput, true);
      firstInvalid = firstInvalid || messageInput;
    } else {
      markInvalid(messageInput, false);
    }

    if (firstInvalid) {
      firstInvalid.focus();
      setStatus('Please check the highlighted fields and try again.', 'error');
      return false;
    }
    return true;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearStatus();

    var payload = {
      name: nameInput.value.trim(),
      email: emailInput.value.trim(),
      topic: topicSelect.value,
      subject: document.getElementById('subject').value.trim(),
      message: messageInput.value.trim(),
      website: (form.querySelector('.hp') || {}).value || '',
    };

    if (!validate(payload)) return;

    submitBtn.disabled = true;
    var originalLabel = submitBtn.innerHTML;
    submitBtn.textContent = 'Sending…';

    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(function (response) {
        return response.json().then(function (data) {
          return { ok: response.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok || !result.data.success) {
          throw new Error((result.data && result.data.error) || 'Something went wrong. Please try again.');
        }

        form.classList.add('hidden');
        successEl.classList.remove('hidden');

        var autoReply = result.data.autoReply === 'sent';
        document.getElementById('successHeadline').textContent = autoReply ? 'Request received — check your inbox' : 'Request received';
        document.getElementById('successCopy').textContent = autoReply
          ? 'A confirmation email is on its way to ' + payload.email + '. Our team will follow up shortly.'
          : 'Your message reached the team. We will follow up shortly.';

        form.reset();
        topicSelect.value = state.events[0] ? state.events[0].id : 'contact';
        renderPreview();
      })
      .catch(function (error) {
        setStatus(error.message || 'Network error. Please try again.', 'error');
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalLabel;
      });
  });

  document.getElementById('demoReset').addEventListener('click', function () {
    successEl.classList.add('hidden');
    form.classList.remove('hidden');
    clearStatus();
    nameInput.focus();
  });

  nameInput.addEventListener('input', renderPreview);
  topicSelect.addEventListener('change', renderPreview);

  /* -------------------------------------------------------------- copy */

  document.querySelectorAll('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      var target = document.getElementById(button.getAttribute('data-copy'));
      if (!target) return;
      var text = target.textContent;
      var done = function () {
        var label = button.textContent;
        button.textContent = 'Copied';
        setTimeout(function () { button.textContent = label; }, 1600);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {});
      } else {
        var area = document.createElement('textarea');
        area.value = text;
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); done(); } catch (err) { /* ignore */ }
        document.body.removeChild(area);
      }
    });
  });

  /* -------------------------------------------------------------- init */

  renderPreview();

  fetch('/api/site-config')
    .then(function (response) { return response.json(); })
    .then(function (data) { if (data && data.success) applyConfig(data); })
    .catch(function () { /* keep defaults */ });
})();
