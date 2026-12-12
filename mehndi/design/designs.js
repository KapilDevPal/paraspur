/** /mehndi/design/: Mehndi designs from the public Mehndi Design API. */
import { esc, safeUrl, shareLink } from '../../src/content-api.js';
import { startGallery } from '../../src/content-gallery.js';

const $ = (id) => document.getElementById(id);
let current = null;

function card(d) {
  const thumb = safeUrl(d.thumbnail_url);
  return `
    <button type="button" data-open="${esc(d.id)}" class="group text-left bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition">
      <div class="aspect-[4/5] bg-slate-100 overflow-hidden">
        ${thumb ? `<img src="${esc(thumb)}" alt="${esc(d.title)} mehndi design" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition duration-300">` : ''}
      </div>
      <div class="p-3">
        <p class="text-sm font-bold text-slate-900 truncate">${esc(d.title)}</p>
        <p class="text-[11px] font-semibold uppercase tracking-wider text-[#9C7A3C] truncate">${esc(d.category?.name || 'Mehndi')}${d.featured ? ' · ★ Featured' : ''}</p>
      </div>
    </button>`;
}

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
  const result = await shareLink(`${current.title} – Mehndi Design`, location.href);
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
