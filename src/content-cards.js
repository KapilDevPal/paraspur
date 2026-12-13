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

/** Mehndi design card: same look as the prompt card (white, soft shadow, square picture on phones). */
export function mehndiCard(d, eager = false) {
  const thumb = safeUrl(d.thumbnail_url);
  const href = esc(itemPath(MEHNDI_BASE, d, 'mehndi-design'));
  const cat = d.category?.name || 'Mehndi';
  const counts = countsText(d.stats);
  return `
    <article data-open="${esc(d.id)}" class="group h-full flex flex-col bg-white rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(21,21,27,.05),0_6px_18px_-6px_rgba(21,21,27,.12)] hover:shadow-[0_2px_4px_rgba(21,21,27,.06),0_12px_28px_-8px_rgba(101,31,43,.25)] transition cursor-pointer">
      <a href="${href}" class="block aspect-square md:aspect-[4/5] bg-[#F7E9EB] overflow-hidden" tabindex="-1" aria-hidden="true">
        ${thumb ? `<img src="${esc(thumb)}" alt="${esc(d.title)} – ${esc(cat)} mehndi design" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} class="w-full h-full object-cover md:object-contain">` : ''}
      </a>
      <div class="flex-1 flex flex-col px-2.5 pt-2 pb-2.5">
        <h3 class="font-display text-[13.5px] md:text-[15px] font-extrabold leading-[1.25] text-[#15151B] truncate"><a href="${href}">${esc(d.title)}</a></h3>
        <p class="mt-0.5 md:mt-auto md:pt-2 text-[11.5px] leading-[15px] font-semibold text-[#651F2B] truncate">${esc(cat)}</p>
        ${counts ? `<p class="text-[11px] leading-[15px] text-[#9C9CA6] truncate">${esc(counts)}</p>` : ''}
      </div>
    </article>`;
}

/** 1520 → "1.5k", 2300000 → "2.3M". */
export function shortCount(n) {
  n = Number(n) || 0;
  if (n < 1000) return String(n);
  const [d, u] = n < 1e6 ? [1e3, 'k'] : [1e6, 'M'];
  return `${(n / d).toFixed(n < 10 * d ? 1 : 0).replace(/\.0$/, '')}${u}`;
}

/** "12 copies · 4 likes" (prompts) or "12 saves · 4 likes" (mehndi designs); '' when both are 0 or missing. */
export function countsText(stats) {
  const part = (n, one, many) => (n > 0 ? `${shortCount(n)} ${n === 1 ? one : many}` : '');
  const use = stats && 'saves' in stats ? part(stats.saves, 'save', 'saves') : part(stats?.copies, 'copy', 'copies');
  return [use, part(stats?.likes, 'like', 'likes')].filter(Boolean).join(' · ');
}

/** Description, unless it is empty or an admin paste of raw JSON. */
export function promptDescription(p) {
  const d = String(p.description || '').trim();
  return /^[[{]/.test(d) ? '' : d;
}

/*
 * Prompt cards follow the Trending AI Prompt app: a white card with a soft
 * shadow, the whole 4:5 picture (not cropped), the title, a short description,
 * the category and the counts. The card links to the prompt's own page; on
 * /aiprompt/ a click opens the popup instead.
 */
export function promptCard(p, eager = false) {
  const thumb = safeUrl(p.thumbnail_url);
  const href = esc(itemPath(PROMPT_BASE, p, 'ai-prompt'));
  const counts = countsText(p.stats);
  const about = promptDescription(p) || p.prompt;
  return `
    <article data-open="${esc(p.id)}" class="group h-full flex flex-col bg-white rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(21,21,27,.05),0_6px_18px_-6px_rgba(21,21,27,.12)] hover:shadow-[0_2px_4px_rgba(21,21,27,.06),0_12px_28px_-8px_rgba(58,12,163,.25)] transition cursor-pointer">
      <a href="${href}" class="block aspect-square md:aspect-[4/5] bg-[#F1EDFB] overflow-hidden" tabindex="-1" aria-hidden="true">
        ${thumb ? `<img src="${esc(thumb)}" alt="${esc(p.title)} – AI photo example" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} class="w-full h-full object-cover object-top md:object-contain">` : ''}
      </a>
      <div class="flex-1 flex flex-col px-2.5 pt-2 pb-2.5">
        <h3 class="font-display text-[13.5px] md:text-[15px] font-extrabold leading-[1.25] text-[#15151B] truncate"><a href="${href}">${esc(p.title)}</a></h3>
        <p class="hidden md:block text-[12px] leading-[16px] text-[#6B6B76] line-clamp-2 mt-1">${esc(about)}</p>
        <p class="mt-0.5 md:mt-auto md:pt-2 text-[11.5px] leading-[15px] font-semibold text-[#3A0CA3] truncate">${esc(p.category?.name || 'AI Prompt')}</p>
        ${counts ? `<p class="text-[11px] leading-[15px] text-[#9C9CA6] truncate">${esc(counts)}</p>` : ''}
      </div>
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
export const emojiFor = (c) => c.emoji || CATEGORY_EMOJI.find(([re]) => re.test(`${c.slug} ${c.name}`.toLowerCase()))?.[1] || '🖼️';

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

/**
 * Two picture cards that send readers of other pages to /aiprompt/ and
 * /mehndi/design/: one trending prompt and one mehndi design, each opening in
 * its gallery's popup (?id=). seo-plugin.js fills <div data-content-promo></div>
 * with this at build time; without API data it shows the plain section cards.
 */
export function promoCards(prompt, design) {
  const pImg = safeUrl(prompt?.thumbnail_url) || '/images/cards/aiprompt.svg';
  const dImg = safeUrl(design?.thumbnail_url) || '/images/cards/mehndi.svg';
  const pHref = prompt?.id ? `${PROMPT_BASE}?id=${encodeURIComponent(prompt.id)}` : PROMPT_BASE;
  const dHref = design?.id ? `${MEHNDI_BASE}?id=${encodeURIComponent(design.id)}` : MEHNDI_BASE;
  const card = (href, img, alt, chip, chipCls, title, line, hi, cta, ctaCls, fit) => `
      <a href="${esc(href)}" class="group flex flex-col bg-white rounded-2xl overflow-hidden ring-1 ring-slate-900/5 shadow-[0_8px_30px_-14px_rgba(15,23,42,.35)] hover:-translate-y-0.5 transition">
        <span class="relative block aspect-[4/5] bg-slate-100 overflow-hidden">
          <img src="${esc(img)}" alt="${esc(alt)}" loading="lazy" width="400" height="500" class="w-full h-full ${fit} group-hover:scale-105 transition duration-300">
          <span class="absolute left-2 top-2 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${chipCls}">${chip}</span>
        </span>
        <span class="flex-1 flex flex-col p-3">
          <span class="block font-display font-extrabold text-[14px] md:text-base leading-tight text-slate-900 line-clamp-2">${esc(title)}</span>
          <span class="block text-[12px] text-slate-500 mt-1 line-clamp-2">${line}</span>
          <span class="block text-[11.5px] font-semibold text-slate-500 mt-0.5" lang="hi">${hi}</span>
          <span class="mt-auto pt-2.5 text-[13px] font-bold ${ctaCls}">${cta} →</span>
        </span>
      </a>`;
  return `
    <section class="not-prose mt-12" aria-labelledby="promo-title">
      <h2 id="promo-title" class="font-display font-black text-xl md:text-2xl text-slate-900">Free on Paraspur.com</h2>
      <p class="text-sm text-slate-500 mb-4" lang="hi">मुफ़्त एआई फोटो प्रॉम्प्ट और मेहंदी डिज़ाइन</p>
      <div class="grid grid-cols-2 gap-3 md:gap-5">${card(pHref, pImg, `${prompt?.title || 'AI photo prompt'} – AI photo example`, '✨ AI Photo Prompt', 'bg-[#3A0CA3] text-white',
        prompt?.title || 'AI Photo Prompts', 'Copy a prompt, add your photo in ChatGPT or Gemini.', 'एक टैप में प्रॉम्प्ट कॉपी करें', 'Try this prompt', 'text-[#3A0CA3]', 'object-cover object-top')}${card(dHref, dImg, `${design?.title || 'Mehndi design'} – mehndi design`, '🖐️ Mehndi Design', 'bg-[#651F2B] text-white',
        design?.title || 'Mehndi Designs', 'Bridal, Arabic and simple designs, free to save.', 'दुल्हन और आसान मेहंदी डिज़ाइन', 'See this design', 'text-[#651F2B]', 'object-cover')}
      </div>
    </section>`;
}
