// Contact form: sends the message to our API, which saves it and emails it to
// the inbox. If the API cannot be reached, opens the visitor's email app instead.
const API = 'https://mandirpedia.com/api/v1/site_messages';
const INBOX = 'akcatalystsoftware@gmail.com';

const TOPICS = {
  listing: 'Business Listing',
  update: 'Directory Update',
  news: 'News Tip',
  village: 'Village Data',
  general: 'General Inquiry',
};

const $ = (id) => document.getElementById(id);

function readForm() {
  return {
    site: 'paraspur.com',
    full_name: $('contact-name').value.trim(),
    email: $('contact-email').value.trim(),
    phone: $('contact-phone').value.trim(),
    category: $('contact-category').value,
    message: $('contact-message').value.trim(),
    page_url: location.href.slice(0, 500),
    website: $('contact-website').value,
  };
}

function check(data) {
  if (data.full_name.length < 2) return ['contact-name', 'Please enter your name. / कृपया अपना नाम लिखें।'];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return ['contact-email', 'Please enter a valid email. / सही ईमेल लिखें।'];
  if (data.phone && !/^[+\d\s()-]{6,20}$/.test(data.phone)) return ['contact-phone', 'Please check the phone number. / फ़ोन नंबर जाँचें।'];
  if (data.message.length < 10) return ['contact-message', 'Please write a few more words (at least 10 letters). / थोड़ा और विवरण लिखें।'];
  return null;
}

function mailtoUrl(data) {
  const subject = encodeURIComponent(`${data.category} - Paraspur.com [from ${data.full_name}]`);
  const body = encodeURIComponent(
    `Hello Paraspur.com Team,\n\nName: ${data.full_name}\nEmail: ${data.email}\n` +
    `Phone: ${data.phone || 'Not provided'}\nCategory: ${data.category}\n\n${data.message}\n`
  );
  return `mailto:${INBOX}?subject=${subject}&body=${body}`;
}

function showError(text) {
  const box = $('contact-error');
  box.textContent = text;
  box.classList.toggle('hidden', !text);
}

function showSuccess(viaEmailApp) {
  $('contact-form').classList.add('hidden');
  const banner = $('form-success-banner');
  if (viaEmailApp) {
    $('form-success-title').textContent = '✉️ Your email app is opening… / ईमेल ऐप खुल रहा है…';
    $('form-success-text').textContent = `Please press Send in your email app. If nothing opened, write to ${INBOX}.`;
  }
  banner.classList.remove('hidden');
  banner.focus({ preventScroll: true });
  banner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  window.gtag?.('event', 'generate_lead', { method: viaEmailApp ? 'mailto' : 'form' });
}

async function send(data) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
      signal: ctrl.signal,
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, error: json?.error?.message };
  } finally {
    clearTimeout(timer);
  }
}

function init() {
  const form = $('contact-form');
  if (!form) return;

  // /contact.html?topic=listing picks the topic for the visitor.
  const topic = TOPICS[new URLSearchParams(location.search).get('topic')];
  if (topic) $('contact-category').value = topic;

  const button = $('contact-submit');
  const label = button.textContent;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError('');
    const data = readForm();
    const problem = check(data);
    if (problem) {
      showError(problem[1]);
      $(problem[0]).focus();
      return;
    }

    button.disabled = true;
    button.textContent = 'Sending… / भेजा जा रहा है…';
    try {
      const result = await send(data);
      if (result.ok) return showSuccess(false);
      if (result.status === 422) return showError(result.error || 'Please check the form.');
      if (result.status === 429) return showError('Too many messages from your network. Please try again later or email ' + INBOX + '.');
      throw new Error(`HTTP ${result.status}`);
    } catch {
      // Network down or server error: fall back to the visitor's email app.
      window.location.href = mailtoUrl(data);
      showSuccess(true);
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });

  $('contact-again')?.addEventListener('click', () => {
    form.reset();
    form.classList.remove('hidden');
    $('form-success-banner').classList.add('hidden');
    $('contact-name').focus();
  });

  const copyBtn = $('copy-email-btn');
  copyBtn?.addEventListener('click', async () => {
    const span = copyBtn.querySelector('span');
    try {
      await navigator.clipboard.writeText(INBOX);
      span.textContent = 'Copied!';
    } catch {
      span.textContent = INBOX;
    }
    setTimeout(() => { span.textContent = 'Copy Email'; }, 2500);
  });
}

init();
