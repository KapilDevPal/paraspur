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

/*
 * Cards and the category rail follow the Trending AI Prompt Android app:
 * a 3:4 picture with a dark tag in the corner, a bold one-line title, a
 * two-line preview and a soft accent "Copy" button. Colours come from the
 * page's --accent / --accent-soft variables, so one card works on both pages.
 */
const tag = (text) =>
  `<span class="absolute left-2 top-2 max-w-[85%] truncate px-2 py-0.5 rounded-full bg-black/60 text-white text-[10.5px] font-semibold">${esc(text)}</span>`;

export function mehndiCard(d, eager = false) {
  const thumb = safeUrl(d.thumbnail_url);
  const cat = d.category?.name || 'Mehndi';
  return `
    <a href="${esc(itemPath(MEHNDI_BASE, d, 'mehndi-design'))}" data-open="${esc(d.id)}" class="group flex flex-col bg-white rounded-xl border border-[#E7E8EC] overflow-hidden hover:shadow-lg transition">
      <span class="relative block aspect-[3/4] bg-[#EEF0F4] overflow-hidden">
        ${thumb ? `<img src="${esc(thumb)}" alt="${esc(d.title)} – ${esc(cat)} mehndi design" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} class="w-full h-full object-cover group-hover:scale-105 transition duration-300">` : ''}
        ${d.featured ? tag('★ Featured') : ''}
      </span>
      <span class="block px-2 py-2">
        <span class="block text-[13.5px] font-bold text-[#14151A] truncate">${esc(d.title)}</span>
        <span class="block text-[11.5px] text-[#5F6370] truncate">${esc(cat)}</span>
      </span>
    </a>`;
}

/**
 * @param {object} p        prompt
 * @param {boolean} eager   first cards on the page load at once
 * @param {object} [opts]   { link: true } swaps the Copy button for a link to the
 *                          prompt's page (used on single-prompt pages)
 */
export function promptCard(p, eager = false, opts = {}) {
  const thumb = safeUrl(p.thumbnail_url);
  const href = esc(itemPath(PROMPT_BASE, p, 'ai-prompt'));
  const action = opts.link
    ? `<a href="${href}" class="w-full h-8 inline-flex items-center justify-center rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] text-[13px] font-bold">View prompt</a>`
    : `<button type="button" data-no-open data-copy="${esc(p.id)}" class="w-full h-8 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] text-[13px] font-bold active:opacity-75">Copy</button>`;
  return `
    <article data-open="${esc(p.id)}" class="group cursor-pointer flex flex-col bg-white rounded-xl border border-[#E7E8EC] overflow-hidden hover:shadow-lg transition">
      <a href="${href}" class="relative block aspect-[3/4] bg-[#EEF0F4] overflow-hidden" tabindex="-1" aria-hidden="true">
        ${thumb ? `<img src="${esc(thumb)}" alt="${esc(p.title)} – AI photo example" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} class="w-full h-full object-cover group-hover:scale-105 transition duration-300">` : ''}
        ${p.ai_tool ? tag(p.ai_tool) : ''}
      </a>
      <div class="px-2 pt-2 flex-1">
        <h3 class="text-[13.5px] font-bold text-[#14151A] truncate"><a href="${href}">${esc(p.title)}</a></h3>
        <p class="text-[11.5px] leading-[15px] text-[#5F6370] line-clamp-2 mt-0.5">${esc(p.prompt)}</p>
      </div>
      <div class="p-2">${action}</div>
    </article>`;
}

// Picture for a category in the rail when the API sends no icon.
const CATEGORY_EMOJI = [
  [/all/, '✨'], [/bridal|dulhan|wedding|shaadi/, '👰'], [/couple|love|romantic/, '💑'], [/arabic/, '🌙'],
  [/mandala|circle/, '🌀'], [/finger/, '☝️'], [/feet|foot|leg/, '🦶'], [/kid|child|baby/, '🧒'],
  [/back|full|hand/, '🖐️'], [/festival|diwali|karwa|teej|eid|holi|raksha/, '🪔'], [/anime|cartoon|ghibli/, '🎨'],
  [/portrait|royal|king|queen/, '👑'], [/boy|men|man/, '🧑'], [/girl|women|woman|saree/, '👩'],
  [/vintage|retro|old/, '📷'], [/god|bhakti|devotional/, '🙏'], [/simple|easy|minimal/, '🌿'],
];
const emojiFor = (c) => c.emoji || CATEGORY_EMOJI.find(([re]) => re.test(`${c.slug} ${c.name}`.toLowerCase()))?.[1] || '🖼️';

/** One entry of the left category rail (app style: picture tile, label, accent bar when active). */
export function railItem(c, active) {
  const icon = safeUrl(c.icon_url);
  return `
    <button type="button" data-category="${esc(c.slug)}" aria-pressed="${active}" class="relative w-full min-h-[92px] flex flex-col items-center justify-center gap-1.5 px-1 py-2 ${active ? 'bg-white' : 'hover:bg-white/60'} transition">
      <span class="w-[52px] h-[52px] rounded-xl flex items-center justify-center overflow-hidden border-[1.5px] ${active ? 'border-[var(--accent)] bg-[var(--accent-soft)]' : 'border-transparent bg-white'}">
        ${icon ? `<img src="${esc(icon)}" alt="" class="w-full h-full object-cover" loading="lazy">` : `<span class="text-[26px] leading-none" aria-hidden="true">${emojiFor(c)}</span>`}
      </span>
      <span class="text-[11.5px] leading-[14px] text-center line-clamp-2 ${active ? 'font-bold text-[#14151A]' : 'font-medium text-[#5F6370]'}">${esc(c.name)}</span>
      ${active ? '<span class="absolute right-0 top-[18px] bottom-[18px] w-1 rounded-l bg-[var(--accent)]" aria-hidden="true"></span>' : ''}
    </button>`;
}
