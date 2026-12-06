document.getElementById('year').textContent = new Date().getFullYear();

const form = document.getElementById('contactForm');
const messageEl = document.getElementById('formMessage');
const submitBtn = document.getElementById('submitBtn');

const API_BASE = window.location.origin;

function showMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = `form-message ${type}`;
  messageEl.classList.remove('hidden');
}

function hideMessage() {
  messageEl.classList.add('hidden');
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMessage();
  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending...';

  const formData = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    subject: form.subject.value.trim(),
    topic: form.topic.value.trim(),
    message: form.message.value.trim(),
  };

  try {
    const res = await fetch(`${API_BASE}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData),
    });

    const data = await res.json();

    if (res.ok && data.success) {
      showMessage('Message sent successfully! Check your email for a confirmation.', 'success');
      form.reset();
    } else {
      showMessage(data.error || 'Failed to send message. Please try again.', 'error');
    }
  } catch (err) {
    showMessage('Network error. Please make sure the server is running.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send Message';
  }
});
