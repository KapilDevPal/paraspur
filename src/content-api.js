/**
 * Public Mehndi Design and Prompt AI APIs (AK Catalyst backend).
 * No login or key is needed. Docs: docs/apps/MOBILE_APP_INTEGRATION.md in the
 * backend repo. Override the address with VITE_CONTENT_API (e.g. for local testing).
 */
export const API_BASE = (import.meta.env.VITE_CONTENT_API || 'https://mandirpedia.com/api/v1').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** GET a JSON API. Times out after 15 s and waits once if the server says "too many requests". */
export async function apiGet(path, params = {}, attempt = 1) {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  let res;
  try {
    res = await fetch(`${API_BASE}${path}${qs ? `?${qs}` : ''}`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch {
    throw new ApiError('Could not connect. Please check your internet and try again.', 0);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 429 && attempt === 1) {
    const wait = Number(res.headers.get('Retry-After') || 5);
    if (wait <= 10) {
      await new Promise((r) => setTimeout(r, wait * 1000));
      return apiGet(path, params, 2);
    }
  }

  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new ApiError(data?.error?.message || 'Something went wrong. Please try again.', res.status);
  }
  return data;
}

/** Escape text for innerHTML. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** Only allow https image links. */
export function safeUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function chip(label, active, attrs, colors) {
  const base = 'shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition';
  const look = active ? colors.active : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400';
  return `<button type="button" class="${base} ${look}" aria-pressed="${active}" ${attrs}>${esc(label)}</button>`;
}

/** Copy text, with a fallback for older browsers. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

/** Share a link with the phone's share sheet, or copy it. Returns "shared", "copied" or "". */
export async function shareLink(title, url) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return 'shared';
    } catch {
      return '';
    }
  }
  return (await copyText(url)) ? 'copied' : '';
}
