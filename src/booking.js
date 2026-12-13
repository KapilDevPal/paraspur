/**
 * Wedding booking request form (bridal makeup, mehndi, photographer, dulhan
 * package) on the directory pages. Sends to the same inbox as the contact
 * form (POST /api/v1/site_messages, emailed to the team and saved in Admin →
 * Site Messages). The message starts with "BOOKING REQUEST" so it is easy to
 * find. If the API can't be reached, opens the visitor's email app instead.
 *
 * Markup: <form data-booking> with fields named name, phone, email, service,
 * date, place, notes, website (hidden honeypot), and a [data-booking-status].
 */
const API = 'https://mandirpedia.com/api/v1/site_messages';
const INBOX = 'akcatalystsoftware@gmail.com';

function read(form) {
  const v = (name) => (form.elements[name]?.value || '').trim();
  return {
    name: v('name'),
    phone: v('phone'),
    email: v('email'),
    service: v('service'),
    date: v('date'),
    place: v('place'),
    notes: v('notes'),
    website: v('website'),
  };
}

function check(d) {
  if (d.name.length < 2) return ['name', 'Please enter your name. / कृपया अपना नाम लिखें।'];
  if (!/^[+\d\s()-]{10,20}$/.test(d.phone)) return ['phone', 'Please enter a 10-digit mobile number. / 10 अंकों का मोबाइल नंबर लिखें।'];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return ['email', 'Please enter a valid email for the confirmation. / सही ईमेल लिखें।'];
  return null;
}

function message(d) {
  return [
    'BOOKING REQUEST',
    `Service: ${d.service}`,
    `Wedding / event date: ${d.date || 'not decided'}`,
    `Place: ${d.place || 'not given'}`,
    `Mobile: ${d.phone}`,
    d.notes && `Notes: ${d.notes}`,
  ].filter(Boolean).join('\n');
}

function status(form, text, ok) {
  const box = form.querySelector('[data-booking-status]');
  box.textContent = text;
  box.className = `text-sm font-semibold mt-3 ${ok ? 'text-green-700' : 'text-red-600'}`;
}

async function submit(form) {
  const d = read(form);
  if (d.website) return; // bots fill the hidden field
  const problem = check(d);
  if (problem) {
    status(form, problem[1], false);
    form.elements[problem[0]]?.focus();
    return;
  }
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  const label = button.textContent;
  button.textContent = 'Sending… / भेज रहे हैं…';
  const body = {
    site: 'paraspur.com',
    full_name: d.name,
    email: d.email,
    phone: d.phone,
    category: 'General Inquiry',
    message: message(d),
    page_url: location.href.slice(0, 500),
  };
  let sent = false;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    sent = res.ok;
    if (!res.ok && res.status === 422) {
      const json = await res.json().catch(() => ({}));
      status(form, json?.error?.message || 'Please check the details. / विवरण जाँचें।', false);
      button.disabled = false;
      button.textContent = label;
      return;
    }
  } catch {
    sent = false;
  }
  window.gtag?.('event', 'generate_lead', { method: sent ? 'booking_form' : 'booking_mailto', service: d.service });
  if (!sent) {
    const subject = encodeURIComponent(`Booking request – ${d.service} – ${d.name}`);
    location.href = `mailto:${INBOX}?subject=${subject}&body=${encodeURIComponent(message(d))}`;
    status(form, 'Your email app is opening – please press Send. / ईमेल ऐप में Send दबाएँ।', true);
  } else {
    form.reset();
    status(form, '✓ Request sent! We will call you on your mobile soon. / अनुरोध मिल गया, हम जल्द कॉल करेंगे।', true);
  }
  button.disabled = false;
  button.textContent = label;
}

document.querySelectorAll('form[data-booking]').forEach((form) => {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit(form);
  });
});
