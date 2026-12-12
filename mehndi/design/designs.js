/** /mehndi/design/: Mehndi designs from the public Mehndi Design API. */
import { esc, safeUrl, shareLink } from '../../src/content-api.js';
import { startGallery } from '../../src/content-gallery.js';
import { mehndiCard, itemPath, MEHNDI_BASE } from '../../src/content-cards.js';

const $ = (id) => document.getElementById(id);
let current = null;
const card = (d) => mehndiCard(d);

function fillDialog(d) {
  current = d;
  $('dialog-image').src = safeUrl(d.image_url);
  $('dialog-image').alt = `${d.title} mehndi design`;
  $('dialog-title').textContent = d.title;
  $('dialog-category').textContent = d.category?.name || '';
  $('dialog-description').textContent = d.description || '';
  $('dialog-tags').innerHTML = d.tags
    .map((t) => `<span class="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full">#${esc(t)}</span>`)
    .join('');
  $('dialog-full').href = safeUrl(d.image_url) || '#';
  $('dialog-note').classList.add('hidden');
}

$('dialog-share').addEventListener('click', async () => {
  if (!current) return;
  const result = await shareLink(`${current.title} – Mehndi Design`, location.origin + itemPath(MEHNDI_BASE, current, 'mehndi-design'));
  if (result === 'copied') {
    $('dialog-note').textContent = 'Link copied. Paste it in WhatsApp to share.';
    $('dialog-note').classList.remove('hidden');
  }
});

startGallery({
  listPath: '/mehndi/designs',
  categoriesPath: '/mehndi/categories',
  listKey: 'designs',
  oneKey: 'design',
  countKey: 'designs_count',
  chipColors: { active: 'bg-[#651F2B] text-white border-[#651F2B]' },
  card,
  fillDialog,
  emptyText: 'New designs are being added. Please check back soon.',
});
