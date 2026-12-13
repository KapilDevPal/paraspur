/**
 * /aiprompt/: AI photo prompts from the public Prompt AI API, laid out like the
 * Trending AI Prompt app.
 *
 *   /aiprompt/                     category row, Trending / Popular / Latest rows, all categories
 *   /aiprompt/?category=wedding    one category, with a Trending | Popular | Latest switch
 *   /aiprompt/?q=anime             search (same switch)
 *   /aiprompt/?sort=trending       "See all" for one row
 *   /aiprompt/?liked=true          prompts this browser liked (only when likes are on)
 *   …&id=<uuid>                    opens one prompt in the popup (old links keep working)
 *
 * API: GET /prompt_ai/categories?sort=trending and /prompt_ai/prompts?sort=…
 * (backend docs/apps/POPULARITY_API.md). Likes and events: src/prompt-track.js.
 */
import { apiGet, copyText, debounce, esc, safeUrl, shareLink } from '../src/content-api.js';
import { promptCard, countsText, promptDescription, emojiFor, itemPath, PROMPT_BASE } from '../src/content-cards.js';
import { startInstallPopup } from '../src/app-install-popup.js';
import { enabled as likesOn, deviceId, track, isLiked, toggleLike } from '../src/prompt-track.js';

const $ = (id) => document.getElementById(id);
const PER_PAGE = 24;
const ROW_SIZE = 10;
const SORTS = ['trending', 'popular', 'latest'];
const ROW_TITLES = { trending: 'Trending this week', popular: 'Popular prompts', latest: 'Latest prompts' };
const UUID = /^[0-9a-f-]{36}$/i;
const TOOL_LINKS = {
  chatgpt: ['ChatGPT', 'https://chatgpt.com/'],
  gemini: ['Gemini', 'https://gemini.google.com/'],
  midjourney: ['Midjourney', 'https://www.midjourney.com/'],
  sora: ['Sora', 'https://sora.chatgpt.com/'],
};

const items = new Map(); // every prompt seen, by id
const catThumbs = new Map(); // category slug → newest picture seen, for categories without an icon
let categories = [];
let current = null; // prompt in the popup
const list = { page: 0, hasMore: false, loading: false, request: 0, total: null };

const remember = (p) => {
  items.set(p.id, p);
  return p;
};
const withDevice = (params) => (likesOn ? { ...params, device_id: deviceId() } : params);

// ---------------------------------------------------------------- URL state

function readState() {
  const u = new URL(location.href).searchParams;
  return {
    category: u.get('category') || '',
    query: (u.get('q') || '').trim(),
    sort: SORTS.includes(u.get('sort')) ? u.get('sort') : '',
    liked: likesOn && u.get('liked') === 'true',
  };
}
let state = readState();
const isHome = () => !state.category && !state.query && !state.sort && !state.liked;

function urlFor(s) {
  const u = new URL(location.pathname, location.origin);
  if (s.category) u.searchParams.set('category', s.category);
  if (s.query) u.searchParams.set('q', s.query);
  if (s.sort) u.searchParams.set('sort', s.sort);
  if (s.liked) u.searchParams.set('liked', 'true');
  return u;
}

/** Go to a view: updates the address (so Back works) and redraws. */
function go(next) {
  // The page we leave keeps no popup id, so Back doesn't land on a closed popup's link.
  const here = new URL(location.href);
  if (here.searchParams.has('id')) {
    here.searchParams.delete('id');
    history.replaceState(null, '', here);
  }
  state = { category: '', query: '', sort: '', liked: false, ...next };
  history.pushState(null, '', urlFor(state));
  render();
  const nav = $('category-chips').closest('nav');
  const top = nav.getBoundingClientRect().top;
  if (top < 0 || top > innerHeight) nav.scrollIntoView({ block: 'start' });
}

window.addEventListener('popstate', () => {
  if ($('item-dialog').open) $('item-dialog').close();
  state = readState();
  render();
});

// ---------------------------------------------------------------- categories

const iconOf = (c) => safeUrl(c.icon_url) || catThumbs.get(c.slug) || '';
const catName = (slug) => categories.find((c) => c.slug === slug)?.name || slug;
const SHADOW = 'shadow-[0_1px_2px_rgba(21,21,27,.05),0_6px_18px_-6px_rgba(21,21,27,.12)]';

function picture(c, cls) {
  const icon = c.slug ? iconOf(c) : '';
  return icon
    ? `<img src="${esc(icon)}" alt="" loading="lazy" class="${cls} object-cover">`
    : `<span class="${cls} flex items-center justify-center text-[26px]" aria-hidden="true">${c.slug ? emojiFor(c) : '✨'}</span>`;
}

function iconLink(href, attrs, on, inner, label, badge = '') {
  return `
    <a href="${href}" ${attrs} ${on ? 'aria-current="page"' : ''} class="relative shrink-0 w-[76px] flex flex-col items-center gap-1 pt-1 pb-2.5">
      <span class="relative w-[60px] h-[60px] rounded-full p-[3px] ${on ? 'ring-2 ring-[#3A0CA3]' : ''}">
        <span class="block w-full h-full rounded-full overflow-hidden bg-[#F1EDFB]">${inner}</span>${badge}
      </span>
      <span class="max-w-full px-0.5 text-[11.5px] leading-[14px] text-center line-clamp-2 ${on ? 'font-bold text-[#3A0CA3]' : 'font-medium text-[#6B6B76]'}">${esc(label)}</span>
      ${on ? '<span class="absolute bottom-0 left-4 right-4 h-[3px] rounded-full bg-[#3A0CA3]" aria-hidden="true"></span>' : ''}
    </a>`;
}

function renderCategoryRow() {
  const active = state.liked || state.query || (state.sort && !state.category) ? null : state.category;
  const all = [{ slug: '', name: 'All' }, ...categories];
  let html = all
    .map((c) => iconLink(
      c.slug ? `?category=${encodeURIComponent(c.slug)}` : PROMPT_BASE,
      `data-category="${esc(c.slug)}"`,
      active === c.slug,
      picture(c, 'w-full h-full'),
      c.name,
      c.trending ? '<span class="absolute -top-0.5 -right-1 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center text-[13px]" title="Trending">🔥</span>' : '',
    ))
    .join('');
  if (likesOn) {
    html += iconLink('?liked=true', 'data-liked', state.liked, '<span class="w-full h-full bg-[#FDE7EC] flex items-center justify-center text-[24px] text-[#E11D48]" aria-hidden="true">♥</span>', 'Liked');
  }
  $('category-chips').innerHTML = html;
  // Keep the chosen category in view on phones.
  const on = $('category-chips').querySelector('[aria-current]');
  if (on) $('category-chips').scrollLeft = Math.max(0, on.offsetLeft - 24);
}

/** "All categories": picture grid grouped by the admin's group; the rest under "More styles". */
function renderCategoryGroups() {
  $('all-categories').classList.toggle('hidden', !categories.length);
  const groups = new Map();
  categories.forEach((c) => {
    const g = String(c.group || '').trim();
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g).push(c);
  });
  const named = [...groups.keys()].filter(Boolean);
  const order = [...named, ''].filter((g) => groups.has(g));
  $('category-groups').innerHTML = order
    .map((g) => `
      ${g || named.length ? `<h3 class="text-[12.5px] font-bold uppercase tracking-wider text-[#9C9CA6] mt-5 mb-2.5">${esc(g || 'More styles')}</h3>` : '<div class="h-3"></div>'}
      <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
        ${groups.get(g).map((c) => `
          <a href="?category=${encodeURIComponent(c.slug)}" data-category="${esc(c.slug)}" class="group block bg-white rounded-2xl overflow-hidden ${SHADOW}">
            <span class="relative block aspect-square bg-[#F1EDFB] overflow-hidden">${picture(c, 'w-full h-full group-hover:scale-105 transition duration-300')}
              ${c.trending ? '<span class="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-white/95 text-[10.5px] font-bold text-[#15151B]">🔥</span>' : ''}</span>
            <span class="block px-2 py-1.5">
              <span class="block text-[12.5px] font-bold text-[#15151B] truncate">${esc(c.name)}</span>
              <span class="block text-[11px] text-[#9C9CA6]">${c.prompts_count} ${c.prompts_count === 1 ? 'prompt' : 'prompts'}</span>
            </span>
          </a>`).join('')}
      </div>`)
    .join('');
}

function renderCategories() {
  renderCategoryRow();
  renderCategoryGroups();
  if (state.category) renderListHead();
}

async function loadCategories() {
  try {
    const data = await apiGet('/prompt_ai/categories', { sort: 'trending' });
    categories = (data.categories || []).filter((c) => c.prompts_count > 0);
  } catch {
    categories = [];
  }
  renderCategories();
}

/** Categories with no icon use their newest prompt's picture (fetched a few at a time). */
async function fillMissingIcons() {
  const missing = categories.filter((c) => !iconOf(c)).slice(0, 30);
  for (let i = 0; i < missing.length; i += 4) {
    await Promise.all(missing.slice(i, i + 4).map(async (c) => {
      try {
        const data = await apiGet('/prompt_ai/prompts', { category: c.slug, sort: 'latest', per_page: 1 });
        const thumb = safeUrl(data.prompts?.[0]?.thumbnail_url);
        if (thumb) catThumbs.set(c.slug, thumb);
      } catch {
        // keep the emoji
      }
    }));
  }
  if (missing.length) renderCategories();
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-category], a[data-liked], a[data-see-all]');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.button > 0) return;
  event.preventDefault();
  if (link.dataset.seeAll) return go({ sort: link.dataset.seeAll });
  if ('liked' in link.dataset) return go({ liked: true });
  const slug = link.dataset.category;
  if (slug === state.category && !state.query && !state.liked && !(state.sort && !slug)) return;
  if (slug) track('open', null, slug);
  go({ category: slug });
});

// ---------------------------------------------------------------- home rows

const rowCard = (p, i) => `<div class="shrink-0 w-[40%] sm:w-[190px] snap-start">${promptCard(p, i < 2)}</div>`;

async function loadRow(sort) {
  const box = document.querySelector(`[data-row-items="${sort}"]`);
  const prerendered = box.children.length > 0; // written in at build time by seo-plugin.js
  if (!prerendered) box.innerHTML = Array.from({ length: 4 }, () => '<div class="shrink-0 w-[40%] sm:w-[190px] aspect-[4/6] rounded-2xl bg-[#ECEAF2] animate-pulse"></div>').join('');
  try {
    const data = await apiGet('/prompt_ai/prompts', withDevice({ sort, per_page: ROW_SIZE }));
    return { sort, box, rows: (data.prompts || []).map(remember) };
  } catch {
    if (!prerendered) box.closest('section').classList.add('hidden');
    return { sort, box, rows: null };
  }
}

async function loadHome() {
  const results = await Promise.all(SORTS.map(loadRow));
  const ids = (sort) => results.find((r) => r.sort === sort)?.rows?.map((p) => p.id).join() || '';
  results.forEach(({ sort, box, rows }) => {
    if (!rows) return;
    // Until people have used the site for a while, popular has the same order as trending: show it once.
    const same = sort === 'popular' && ids('popular') === ids('trending');
    box.closest('section').classList.toggle('hidden', !rows.length || same);
    box.innerHTML = rows.map(rowCard).join('');
  });
  // Newest pictures first, for categories without an icon.
  const latest = results.find((r) => r.sort === 'latest')?.rows || [];
  [...latest, ...items.values()].forEach((p) => {
    const slug = p.category?.slug;
    const thumb = safeUrl(p.thumbnail_url);
    if (slug && thumb && !catThumbs.has(slug)) catThumbs.set(slug, thumb);
  });
}

// ---------------------------------------------------------------- list view

function heading() {
  if (state.liked) return 'Liked prompts';
  if (state.query) return `Results for “${state.query}”`;
  if (state.category) {
    const name = catName(state.category);
    return /prompts?$/i.test(name) ? name : `${name} Prompts`;
  }
  return ROW_TITLES[state.sort] || 'All prompts';
}

function renderListHead() {
  $('grid-heading').textContent = heading();
  const n = list.total;
  $('grid-count').textContent = n === null ? '' : `· ${n}${list.more ? '+' : ''} ${n === 1 && !list.more ? 'prompt' : 'prompts'}`;
  const sort = state.sort || 'trending';
  $('sort-switch').classList.toggle('hidden', state.liked);
  $('sort-switch').querySelectorAll('[data-sort]').forEach((b) => {
    const on = b.dataset.sort === sort;
    b.setAttribute('aria-pressed', on);
    b.className = `h-8 px-3.5 rounded-full text-[12.5px] font-bold transition ${on ? 'bg-[#3A0CA3] text-white' : 'text-[#6B6B76] hover:text-[#15151B]'}`;
  });
}

function showStatus(html) {
  $('item-status').innerHTML = html;
  $('item-status').classList.toggle('hidden', !html);
}

async function loadList(reset) {
  if (!reset && (list.loading || !list.hasMore)) return;
  const request = ++list.request; // newer views win over older ones
  const grid = $('item-grid');
  list.loading = true;
  $('load-more').classList.add('hidden');
  showStatus('');
  if (reset) {
    list.page = 0;
    list.shown = 0;
    list.total = null;
    grid.innerHTML = Array.from({ length: 8 }, () => '<div class="aspect-[4/6] rounded-2xl bg-[#ECEAF2] animate-pulse"></div>').join('');
    renderListHead();
  }
  try {
    const data = await apiGet('/prompt_ai/prompts', withDevice({
      category: state.category,
      query: state.query,
      sort: state.sort || 'trending',
      liked: state.liked ? 'true' : '',
      page: list.page + 1,
      per_page: PER_PAGE,
    }));
    if (request !== list.request) return;
    const found = (data.prompts || []).map(remember);
    if (reset) grid.innerHTML = '';
    grid.insertAdjacentHTML('beforeend', found.map((p) => promptCard(p)).join(''));
    list.page = data.page || list.page + 1;
    list.hasMore = Boolean(data.has_more);
    list.shown += found.length;
    // The API sends "total"; without it, show what is loaded so far ("24+").
    const hasTotal = typeof data.total === 'number';
    list.total = hasTotal ? data.total : list.shown;
    list.more = !hasTotal && list.hasMore;
    $('load-more').classList.toggle('hidden', !list.hasMore);
    renderListHead();
    if (reset && !found.length) {
      showStatus(state.liked
        ? 'No liked prompts yet. Tap ♡ on a prompt to keep it here.'
        : `Nothing found${state.query ? ` for “${esc(state.query)}”` : ''}. Try another word or category.`);
    }
  } catch (error) {
    if (request !== list.request) return;
    if (reset) grid.innerHTML = '';
    showStatus(`${esc(error.message)} <button type="button" id="retry" class="underline font-bold ml-1">Try again</button>`);
    $('retry')?.addEventListener('click', () => loadList(reset || list.page === 0));
  } finally {
    if (request === list.request) list.loading = false;
  }
}

$('load-more').addEventListener('click', () => loadList(false));
$('sort-switch').addEventListener('click', (event) => {
  const button = event.target.closest('[data-sort]');
  if (!button || button.dataset.sort === (state.sort || 'trending')) return;
  go({ ...state, sort: button.dataset.sort });
});

// ---------------------------------------------------------------- search

// Typing replaces the address as you go; Enter or a #tag adds a Back step.
$('search-input').addEventListener('input', debounce(() => {
  const q = $('search-input').value.trim();
  if (q === state.query || q.length === 1) return;
  state = { category: '', query: q, sort: state.query ? state.sort : '', liked: false };
  history.replaceState(null, '', urlFor(state));
  render();
}, 450));
$('search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  $('search-input').blur();
  const q = $('search-input').value.trim();
  if (q !== state.query) go(q ? { query: q } : {});
});

// ---------------------------------------------------------------- render

function render() {
  const home = isHome();
  $('home-view').classList.toggle('hidden', !home);
  $('list-view').classList.toggle('hidden', home);
  if (document.activeElement !== $('search-input')) $('search-input').value = state.query;
  renderCategoryRow();
  document.dispatchEvent(new Event('bottomnav:update'));
  if (home) showStatus('');
  else loadList(true);
}

// ---------------------------------------------------------------- copy

async function copyPrompt(prompt) {
  const ok = await copyText(prompt.prompt);
  const buttons = document.querySelectorAll('[data-copy-current]');
  // Same feedback as the app: green with a tick.
  buttons.forEach((b) => {
    b.dataset.label ||= b.textContent;
    b.textContent = ok ? '✓ Copied' : 'Copy failed';
    const main = b.id === 'dialog-copy';
    b.classList.toggle('!bg-[#11805B]', ok && main);
    b.classList.toggle('!bg-[#E3F5EC]', ok && !main);
    b.classList.toggle('!text-[#11805B]', ok && !main);
  });
  if (ok) {
    track('copy', prompt.id);
    window.gtag?.('event', 'copy_prompt', { item: prompt.id });
  }
  clearTimeout(copyPrompt.timer);
  copyPrompt.timer = setTimeout(() => buttons.forEach((b) => {
    b.textContent = b.dataset.label;
    b.classList.remove('!bg-[#11805B]', '!bg-[#E3F5EC]', '!text-[#11805B]');
  }), 1800);
}
document.querySelectorAll('[data-copy-current]').forEach((b) => b.addEventListener('click', () => current && copyPrompt(current)));

// ---------------------------------------------------------------- popup

const dialog = $('item-dialog');

/** "ChatGPT, Gemini" → [["ChatGPT", url], ["Gemini", url]]; ChatGPT and Gemini when none is known. */
function toolsFor(text) {
  const found = String(text || '').split(/,|\/|\||&|\band\b/i).map((t) => TOOL_LINKS[t.trim().toLowerCase()]).filter(Boolean);
  return found.length ? [...new Map(found.map((t) => [t[0], t])).values()] : [TOOL_LINKS.chatgpt, TOOL_LINKS.gemini];
}

function renderCounts(p) {
  const counts = countsText(p.stats);
  $('dialog-counts').textContent = counts;
  $('dialog-counts').classList.toggle('hidden', !counts);
  if (!likesOn) return;
  const on = isLiked(p);
  const like = $('dialog-like');
  like.classList.remove('hidden');
  like.setAttribute('aria-pressed', on);
  like.setAttribute('aria-label', on ? 'Remove like' : 'Like');
  like.textContent = on ? '♥' : '♡';
  like.classList.toggle('text-[#E11D48]', on);
  like.classList.toggle('!bg-[#FDE7EC]', on);
}

function fillDialog(p) {
  current = remember(p);
  $('dialog-image').src = safeUrl(p.image_url) || safeUrl(p.thumbnail_url);
  $('dialog-image').alt = p.title;
  $('dialog-category').textContent = [p.category?.name, p.ai_tool && `Works with ${p.ai_tool}`].filter(Boolean).join(' · ');
  $('dialog-title').textContent = p.title;
  renderCounts(p);
  $('dialog-tags').innerHTML = (p.tags || [])
    .filter(Boolean)
    .map((t) => `<button type="button" data-tag="${esc(t)}" class="h-8 px-3 rounded-full bg-[#F1EDFB] text-[#3A0CA3] text-[12.5px] font-semibold hover:bg-[#E3DBF7]">#${esc(t)}</button>`)
    .join('');
  const about = promptDescription(p);
  $('dialog-description').textContent = about;
  $('dialog-description').classList.toggle('hidden', !about);
  $('dialog-prompt').textContent = p.prompt;
  $('dialog-tools').innerHTML = toolsFor(p.ai_tool)
    .map(([name, href]) => `<a href="${href}" target="_blank" rel="noopener" class="h-10 px-4 inline-flex items-center rounded-full border border-[#E3DBF7] bg-white text-[13.5px] font-bold text-[#3A0CA3] hover:bg-[#F1EDFB]">Open ${name} ↗</a>`)
    .join('');
  $('dialog-note').classList.add('hidden');
  dialog.scrollTop = 0;
  loadMoreLikeThis(p);
}

/** 6 prompts from the same category, most popular first. */
async function loadMoreLikeThis(p) {
  const box = $('dialog-more');
  box.classList.add('hidden');
  if (!p.category?.slug) return;
  try {
    const data = await apiGet('/prompt_ai/prompts', withDevice({ category: p.category.slug, sort: 'popular', per_page: 7 }));
    if (current !== p) return;
    const more = (data.prompts || []).filter((x) => x.id !== p.id).slice(0, 6).map(remember);
    $('dialog-more-grid').innerHTML = more
      .map((x) => {
        const thumb = safeUrl(x.thumbnail_url);
        return `
        <a href="${esc(itemPath(PROMPT_BASE, x, 'ai-prompt'))}" data-open="${esc(x.id)}" class="block">
          <span class="block aspect-[4/5] rounded-xl overflow-hidden bg-[#F1EDFB]">${thumb ? `<img src="${esc(thumb)}" alt="" loading="lazy" class="w-full h-full object-contain">` : ''}</span>
          <span class="block mt-1 text-[12px] font-semibold leading-tight text-[#15151B] line-clamp-2">${esc(x.title)}</span>
        </a>`;
      })
      .join('');
    box.classList.toggle('hidden', !more.length);
  } catch {
    // no "More like this" offline
  }
}

function openItem(p) {
  fillDialog(p);
  const u = new URL(location.href);
  u.searchParams.set('id', p.id);
  history.replaceState(null, '', u);
  if (!dialog.open) dialog.showModal();
  track('view', p.id);
}

async function openById(id) {
  const known = items.get(id);
  if (known) return openItem(known);
  try {
    const data = await apiGet(`/prompt_ai/prompts/${encodeURIComponent(id)}`, withDevice({}));
    openItem(data.prompt);
  } catch (error) {
    const u = new URL(location.href);
    u.searchParams.delete('id');
    history.replaceState(null, '', u);
    if (error.status === 404) {
      if (isHome()) go({ sort: 'latest' });
      showStatus('That prompt is no longer available. Here are the latest ones.');
    }
  }
}

// Cards everywhere (rows, grid, "More like this") open the popup; Ctrl/⌘-click opens the prompt's own page.
document.addEventListener('click', (event) => {
  const card = event.target.closest('[data-open]');
  if (!card || event.ctrlKey || event.metaKey || event.shiftKey || event.button > 0) return;
  event.preventDefault();
  openById(card.dataset.open);
});

$('dialog-tags').addEventListener('click', (event) => {
  const tag = event.target.closest('[data-tag]');
  if (!tag) return;
  dialog.close();
  go({ query: tag.dataset.tag });
});

dialog.addEventListener('close', () => {
  const u = new URL(location.href);
  u.searchParams.delete('id');
  history.replaceState(null, '', u);
});
$('dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close(); // click outside the box
});

$('dialog-share').addEventListener('click', async () => {
  if (!current) return;
  const result = await shareLink(`${current.title} – AI Photo Prompt`, location.origin + itemPath(PROMPT_BASE, current, 'ai-prompt'));
  if (result) track('share', current.id);
  if (result === 'copied') {
    $('dialog-note').textContent = 'Link copied. Paste it in WhatsApp to share.';
    $('dialog-note').classList.remove('hidden');
  }
});

$('dialog-like').addEventListener('click', async () => {
  if (!current) return;
  const p = current;
  const pending = toggleLike(p);
  renderCounts(p); // filled heart at once
  await pending;
  if (current === p) renderCounts(p);
});

// The picture full screen
const zoom = $('zoom-dialog');
$('dialog-zoom').addEventListener('click', () => {
  if (!current) return;
  $('zoom-image').src = safeUrl(current.image_url) || safeUrl(current.thumbnail_url);
  $('zoom-image').alt = current.title;
  zoom.showModal();
});
zoom.addEventListener('click', () => zoom.close());

// ---------------------------------------------------------------- get the app

(function appBar() {
  const IOS_LIVE = false; // true once the App Store listing (id 6846507397) is live
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua);
  const bar = $('app-bar');
  if (ios && !IOS_LIVE) return bar.classList.add('hidden'); // nothing to install yet
  const showIos = IOS_LIVE && !android;
  bar.querySelector('[data-store="android"]').classList.toggle('hidden', ios);
  bar.querySelector('[data-store="ios"]').classList.toggle('hidden', !showIos);
  bar.querySelector('[data-store="ios"]').classList.toggle('inline-flex', showIos);
})();

// ---------------------------------------------------------------- start

render();
Promise.all([loadCategories(), loadHome()]).then(() => {
  renderCategories();
  fillMissingIcons();
});
const startId = new URL(location.href).searchParams.get('id');
if (startId && UUID.test(startId)) openById(startId);

// Phones: invite to install the app (once every few days).
startInstallPopup();
