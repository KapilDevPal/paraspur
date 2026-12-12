/**
 * Grid cards for /mehndi/design/ and /aiprompt/. Used in the browser and by
 * seo-plugin.js, which writes the first page of cards into the HTML at build
 * time so search engines see real designs and prompts without running JS.
 */
import { esc, safeUrl } from './html.js';

export const MEHNDI_BASE = '/mehndi/design/';
export const PROMPT_BASE = '/aiprompt/';

/** "Elegant Peacock Mandala!" → "elegant-peacock-mandala" (ASCII only, max 60 chars). */
export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');
}

/**
 * Own page of one design or prompt, e.g. /mehndi/design/elegant-peacock-b5579614/.
 * Built daily by seo-plugin.js. The id prefix keeps it unique; 404.html sends
 * links to items newer than the last build to the gallery popup.
 */
export function itemPath(base, item, fallback = 'item') {
  return `${base}${slugify(item.title) || fallback}-${String(item.id).slice(0, 8)}/`;
}

export function mehndiCard(d, eager = false) {
  const thumb = safeUrl(d.thumbnail_url);
  return `
    <a href="${esc(itemPath(MEHNDI_BASE, d, 'mehndi-design'))}" data-open="${esc(d.id)}" class="group block text-left bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition">
      <div class="aspect-[4/5] bg-slate-100 overflow-hidden">
        ${thumb ? `<img src="${esc(thumb)}" alt="${esc(d.title)} mehndi design" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} class="w-full h-full object-cover group-hover:scale-105 transition duration-300">` : ''}
      </div>
      <div class="p-3">
        <p class="text-sm font-bold text-slate-900 truncate">${esc(d.title)}</p>
        <p class="text-[11px] font-semibold uppercase tracking-wider text-[#9C7A3C] truncate">${esc(d.category?.name || 'Mehndi')}${d.featured ? ' · ★ Featured' : ''}</p>
      </div>
    </a>`;
}

export function promptCard(p, eager = false) {
  const thumb = safeUrl(p.thumbnail_url);
  return `
    <article data-open="${esc(p.id)}" class="group cursor-pointer bg-white rounded-2xl border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition flex flex-col">
      <div class="aspect-[4/3] bg-slate-100 overflow-hidden">
        ${thumb ? `<img src="${esc(thumb)}" alt="${esc(p.title)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} class="w-full h-full object-cover group-hover:scale-105 transition duration-300">` : ''}
      </div>
      <div class="p-4 flex flex-col flex-1">
        <div class="flex items-center justify-between gap-2">
          <p class="text-[11px] font-bold uppercase tracking-wider text-[#7209B7] truncate">${esc(p.category?.name || 'Prompt')}</p>
          ${p.ai_tool ? `<span class="shrink-0 px-2 py-0.5 bg-indigo-50 text-[#3A0CA3] text-[11px] font-bold rounded-full">${esc(p.ai_tool)}</span>` : ''}
        </div>
        <h3 class="text-base font-bold text-slate-900 mt-1"><a href="${esc(itemPath(PROMPT_BASE, p, 'ai-prompt'))}" class="hover:text-[#3A0CA3]">${esc(p.title)}</a></h3>
        <p class="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">${esc(p.prompt)}</p>
        <div class="flex gap-2 mt-4">
          <button type="button" data-no-open data-copy="${esc(p.id)}" class="flex-1 h-10 bg-[#3A0CA3] text-white text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#2B1A6B] transition">Copy</button>
          <button type="button" class="h-10 px-4 border border-slate-200 text-xs font-bold uppercase tracking-wider rounded-xl hover:border-[#3A0CA3] transition">View</button>
        </div>
      </div>
    </article>`;
}
