// Buttons on a single design or prompt page (built by seo-plugin.js):
//   [data-copy="#element-id"]  copies that element's text (the prompt)
//   [data-share]               native share sheet, or copies the page link
import { copyText, shareLink } from './content-api.js';

const flash = (button, text) => {
  const label = button.dataset.label || (button.dataset.label = button.textContent);
  button.textContent = text;
  setTimeout(() => { button.textContent = label; }, 1800);
};

document.addEventListener('click', async (event) => {
  const copy = event.target.closest('[data-copy]');
  if (copy) {
    const source = document.querySelector(copy.dataset.copy);
    const ok = source && (await copyText(source.textContent.trim()));
    flash(copy, ok ? 'Copied ✓' : 'Copy failed');
    if (ok) window.gtag?.('event', 'copy_prompt', { item: location.pathname });
    return;
  }
  const share = event.target.closest('[data-share]');
  if (share) {
    const result = await shareLink(document.title, location.href.split(/[?#]/)[0]);
    if (result === 'copied') flash(share, 'Link copied ✓');
    if (result) window.gtag?.('event', 'share', { method: result, item: location.pathname });
  }
});

// Prompt pages: invite phone visitors to install the app.
if (location.pathname.startsWith('/aiprompt/')) import('./app-install-popup.js').then((m) => m.startInstallPopup());
