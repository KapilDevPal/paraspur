/**
 * /mehndi/design/: mehndi designs from the public Mehndi Design API, laid out like
 * /aiprompt/ (src/content-app.js): category row, Trending / Popular / Latest rows,
 * sort switch, and a popup with Save picture, Share and Send on WhatsApp.
 * Views, saves, shares and category opens are counted by src/content-track.js.
 */
import { safeUrl } from '../../src/content-api.js';
import { mehndiCard, MEHNDI_BASE } from '../../src/content-cards.js';
import { startContentApp } from '../../src/content-app.js';
import { mehndiTracker as tracker } from '../../src/content-track.js';

const $ = (id) => document.getElementById(id);
const save = $('dialog-save');
const SAVE_LABEL = save.textContent;

function resetSave() {
  clearTimeout(resetSave.timer);
  save.textContent = SAVE_LABEL;
  save.classList.remove('!bg-[#E3F5EC]', '!text-[#11805B]');
}

const app = startContentApp({
  app: 'mehndi',
  listKey: 'designs',
  oneKey: 'design',
  countKey: 'designs_count',
  base: MEHNDI_BASE,
  fallbackSlug: 'mehndi-design',
  noun: ['design', 'designs'],
  Nouns: 'Mehndi Designs',
  card: mehndiCard,
  tracker,
  shareSuffix: 'Mehndi Design',
  moreFit: 'object-cover',
  fillExtra(d) {
    $('dialog-image').alt = `${d.title} mehndi design`;
    const url = app.pageUrl(d);
    $('dialog-whatsapp').href = `https://wa.me/?text=${encodeURIComponent(`${d.title} – mehndi design: ${url}`)}`;
    resetSave();
  },
});

// WhatsApp counts as a share.
$('dialog-whatsapp').addEventListener('click', () => {
  const d = app.current();
  if (d) tracker.track('share', d.id);
});

// ---------------------------------------------------------------- save picture

/** Downloads the full picture; where the image host does not allow that, opens it in a new tab to long-press and save. */
save.addEventListener('click', async () => {
  const d = app.current();
  const url = d && (safeUrl(d.image_url) || safeUrl(d.thumbnail_url));
  if (!url) return;
  const name = `${String(d.slug || d.title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mehndi-design'}.jpg`;
  let saved = false;
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (!res.ok) throw new Error(String(res.status));
    const blob = await res.blob();
    const file = new File([blob], name, { type: blob.type || 'image/jpeg' });
    // Phones: the share sheet has "Save image"; elsewhere a normal download.
    if (/Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: d.title }).catch(() => {});
    } else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
    saved = true;
  } catch {
    window.open(url, '_blank', 'noopener');
  }
  tracker.track('save', d.id);
  window.gtag?.('event', 'save_design', { item: d.id });
  save.textContent = saved ? '✓ Saved' : '✓ Opened – long-press to save';
  save.classList.add('!bg-[#E3F5EC]', '!text-[#11805B]');
  resetSave.timer = setTimeout(resetSave, 2500);
});
