/**
 * Small "Get our app" sheet for Android phone visitors.
 *
 * Google penalises pop-ups that cover the page on mobile, so this is a short
 * bar above the bottom menu, shown after the visitor has spent a few seconds
 * or scrolled. Closing it hides it for 7 days; tapping Install hides it for 30.
 * The Play link carries a referrer, so installs show up in Play Console under
 * Acquisition (utm_source=paraspur).
 */
import { APPS } from './components/apps.js';
import { esc } from './html.js';

const KEY = 'pp_app_prompt';
const DAY = 24 * 60 * 60 * 1000;

/** Which app suits this page. */
function pickApp(path) {
  const byKey = (key) => APPS.find((a) => a.key === key);
  if (/^\/(aiprompt|mehndi)\//.test(path)) {
    return { app: byKey('trending-ai-prompts'), line: 'Copy viral AI photo prompts – wedding, couple & festival', hi: 'शादी और त्योहार की फोटो के लिए एआई प्रॉम्प्ट' };
  }
  if (/temple|tulsidas|ayodhya|history|hanuman/.test(path)) {
    return { app: byKey('hanuman-chalisa'), line: 'Hanuman Chalisa, Bajrang Baan & Aarti – works offline', hi: 'हनुमान चालीसा – बिना इंटरनेट भी' };
  }
  return { app: byKey('mandirpedia'), line: 'Daily Panchang, Aarti, Chalisa & online puja', hi: 'आज का पंचांग, आरती और ऑनलाइन पूजा' };
}

function hiddenUntil() {
  try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; }
}
function hideFor(days) {
  try { localStorage.setItem(KEY, String(Date.now() + days * DAY)); } catch { /* private mode */ }
}

async function alreadyInstalled() {
  try {
    const apps = (await navigator.getInstalledRelatedApps?.()) || [];
    return apps.some((a) => a.platform === 'play');
  } catch {
    return false;
  }
}

function show() {
  const { app, line, hi } = pickApp(location.pathname);
  if (!app || document.getElementById('app-prompt')) return;
  const campaign = location.pathname.split('/')[1] || 'home';
  const referrer = encodeURIComponent(`utm_source=paraspur&utm_medium=web_prompt&utm_campaign=${campaign}`);
  const href = `https://play.google.com/store/apps/details?id=${app.id}&referrer=${referrer}`;

  document.body.insertAdjacentHTML('beforeend', `
    <div id="app-prompt" role="dialog" aria-label="Get the ${esc(app.name)} app"
      class="fixed left-2 right-2 bottom-[4.5rem] md:hidden z-[9998] bg-white rounded-2xl shadow-2xl border border-slate-200 p-3 flex items-center gap-3 translate-y-4 opacity-0 transition duration-300">
      <img src="/images/apps/${esc(app.key)}.webp" alt="" width="48" height="48" class="w-12 h-12 rounded-xl shrink-0">
      <div class="min-w-0 flex-1">
        <p class="text-sm font-bold text-slate-900 truncate">${esc(app.name)} <span class="text-[11px] font-semibold text-slate-500">· Free</span></p>
        <p class="text-xs text-slate-600 leading-snug line-clamp-2">${esc(line)}</p>
        <p class="text-[11px] text-slate-500 truncate" lang="hi">${esc(hi)}</p>
      </div>
      <a id="app-prompt-install" href="${esc(href)}" target="_blank" rel="noopener"
        class="shrink-0 px-4 py-2.5 bg-[#01875f] text-white text-xs font-bold rounded-xl">Install</a>
      <button type="button" id="app-prompt-close" aria-label="Close" class="shrink-0 -mr-1 w-8 h-8 text-xl leading-none text-slate-400">×</button>
    </div>`);

  const box = document.getElementById('app-prompt');
  requestAnimationFrame(() => box.classList.remove('translate-y-4', 'opacity-0'));
  window.gtag?.('event', 'app_prompt_view', { app: app.id });

  const close = (days, event) => {
    hideFor(days);
    box.remove();
    window.gtag?.('event', event, { app: app.id });
  };
  document.getElementById('app-prompt-close').addEventListener('click', () => close(7, 'app_prompt_close'));
  document.getElementById('app-prompt-install').addEventListener('click', () => close(30, 'app_prompt_install'));
}

export function startAppPrompt() {
  const ua = navigator.userAgent;
  // Android phones only (our apps are Android-only); skip in-app web views and our own admin page.
  if (!/Android/i.test(ua) || /; wv\)/.test(ua) || !/Mobile/i.test(ua)) return;
  if (location.pathname.includes('/admin')) return;
  // AI prompt pages have their own install popup (app-install-popup.js).
  if (location.pathname.startsWith('/aiprompt/')) return;
  if (hiddenUntil() > Date.now()) return;

  let started = false;
  const go = async () => {
    if (started) return;
    started = true;
    window.removeEventListener('scroll', onScroll);
    if (await alreadyInstalled()) return;
    show();
  };
  const onScroll = () => {
    const seen = (window.scrollY + window.innerHeight) / document.documentElement.scrollHeight;
    if (seen > 0.35) go();
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  setTimeout(go, 8000);
}
