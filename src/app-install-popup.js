/**
 * "Get the app" popup for phones on /aiprompt/ pages: the Trending AI Prompt
 * app with the official Google Play badge. Android only (there is no iPhone
 * app yet). Shown once, a few seconds after the page opens, and not again for
 * 3 days after it is closed.
 */
const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.trendingaiprompt.app';
const SEEN_KEY = 'promptai:install-popup';
const WAIT_DAYS = 3;
const DELAY_MS = 4000;

function shouldShow() {
  const ua = navigator.userAgent;
  if (!/Android/i.test(ua) || !/Mobi/i.test(ua)) return false;
  if (/; wv\)/.test(ua)) return false; // already inside an app's web view
  try {
    const last = Number(localStorage.getItem(SEEN_KEY) || 0);
    return Date.now() - last > WAIT_DAYS * 864e5;
  } catch {
    return true;
  }
}

function remember() {
  try {
    localStorage.setItem(SEEN_KEY, String(Date.now()));
  } catch {
    // storage blocked: it may show again next visit
  }
}

function build() {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet install-sheet p-0 bg-white backdrop:bg-black/60';
  dialog.setAttribute('aria-labelledby', 'install-title');
  dialog.innerHTML = `
    <div class="relative px-5 pt-6 pb-5 text-center">
      <div class="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1.5 rounded-full bg-[#E3E3EA]" aria-hidden="true"></div>
      <button type="button" data-close class="absolute top-3 right-3 w-10 h-10 rounded-full bg-[#F6F6F8] text-[#15151B] text-2xl leading-none" aria-label="Close">×</button>
      <img src="/images/apps/trending-ai-prompts.webp" alt="" width="76" height="76" class="mx-auto w-[76px] h-[76px] rounded-[20px] shadow-md">
      <h2 id="install-title" class="font-display text-[21px] font-extrabold text-[#15151B] mt-3">Get the Trending AI Prompt app</h2>
      <p class="text-[14px] leading-snug text-[#6B6B76] mt-1.5">New viral photo prompts every day. Copy in one tap, save favourites – free, no sign-up.</p>
      <p class="text-[13px] text-[#6B6B76] mt-1" lang="hi">रोज़ नए एआई फोटो प्रॉम्प्ट – एक टैप में कॉपी करें।</p>
      <a href="${PLAY_URL}" target="_blank" rel="noopener" data-install class="inline-block mt-4">
        <img src="/images/apps/google-play-badge-en.png" alt="Get it on Google Play" width="646" height="250" class="h-[64px] w-auto">
      </a>
      <button type="button" data-close class="block mx-auto mt-1 h-10 px-4 text-[13.5px] font-semibold text-[#9C9CA6]">Not now, continue on website</button>
    </div>`;
  document.body.appendChild(dialog);
  dialog.addEventListener('close', remember);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
    if (event.target.closest('[data-install]')) {
      window.gtag?.('event', 'app_install_click', { app: 'trending-ai-prompts', from: 'popup' });
      dialog.close();
    }
  });
  return dialog;
}

export function startInstallPopup() {
  if (!shouldShow()) return;
  setTimeout(function tryOpen() {
    // Don't cover a prompt the visitor is reading: wait until other popups close.
    if (document.querySelector('dialog[open]')) return setTimeout(tryOpen, 3000);
    const dialog = build();
    dialog.showModal();
    window.gtag?.('event', 'app_install_popup', { app: 'trending-ai-prompts' });
  }, DELAY_MS);
}
