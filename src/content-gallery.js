/**
 * Shared list page for /mehndi/design/ and /aiprompt/: category chips, search,
 * "Load more", and a popup for one item that has its own link (?id=...).
 */
import { apiGet, debounce, esc } from './content-api.js';
import { railItem } from './content-cards.js';

const PER_PAGE = 24;

/**
 * @param {object} cfg
 * @param {string} cfg.listPath      e.g. "/mehndi/designs"
 * @param {string} cfg.categoriesPath e.g. "/mehndi/categories"
 * @param {string} cfg.listKey       "designs" | "prompts"
 * @param {string} cfg.oneKey        "design" | "prompt"
 * @param {string} cfg.countKey      "designs_count" | "prompts_count"
 * @param {string} cfg.allLabel      heading for the "All" category, e.g. "All prompts"
 * @param {[string, string]} cfg.noun  e.g. ["prompt", "prompts"], for the count
 * @param {(item) => string} cfg.card        HTML for one grid card (must contain data-open="<id>")
 * @param {(item) => void} cfg.fillDialog    Fill the popup for one item
 * @param {string} cfg.emptyText
 * @param {(grid: HTMLElement, items: object[]) => void} [cfg.afterRender]
 */
export function startGallery(cfg) {
  const $ = (id) => document.getElementById(id);
  const grid = $('item-grid');
  const status = $('item-status');
  const more = $('load-more');
  const dialog = $('item-dialog');
  const state = { category: new URL(location.href).searchParams.get('category') || '', query: '', page: 0, hasMore: false, loading: false, categories: [], items: new Map(), request: 0 };

  function showStatus(html) {
    status.innerHTML = html;
    status.classList.toggle('hidden', !html);
  }

  // ---------------------------------------------------------------- categories
  async function loadCategories() {
    try {
      const data = await apiGet(cfg.categoriesPath);
      state.categories = data.categories.filter((c) => c[cfg.countKey] > 0);
    } catch {
      state.categories = [];
    }
    // ?category=bridal also finds e.g. "bridal-mehndi"; a link to a category that doesn't exist shows everything.
    if (state.category && state.categories.length && !state.categories.some((c) => c.slug === state.category)) {
      const wanted = state.category.toLowerCase();
      state.category = state.categories.find((c) => c.slug.includes(wanted) || c.name.toLowerCase().includes(wanted))?.slug || '';
      load(true);
    }
    renderChips();
    renderHeading();
  }

  function renderChips() {
    const all = [{ slug: '', name: 'All' }, ...state.categories];
    $('category-chips').innerHTML = all.map((c) => railItem(c, state.category === c.slug)).join('');
  }

  // "Bridal · 24+ designs" above the grid, like the app.
  function renderHeading() {
    const heading = $('grid-heading');
    if (heading) {
      heading.textContent = state.query
        ? `Results for “${state.query}”`
        : state.categories.find((c) => c.slug === state.category)?.name || cfg.allLabel || 'All';
    }
    const count = $('grid-count');
    if (count && cfg.noun) {
      const n = state.items.size;
      count.textContent = n ? `${n}${state.hasMore ? '+' : ''} ${n === 1 && !state.hasMore ? cfg.noun[0] : cfg.noun[1]}` : '';
    }
  }

  // After picking a category low down the page, bring the top of the grid back into view.
  function scrollToGrid() {
    const top = grid.getBoundingClientRect().top;
    if (top < 0) grid.closest('section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('category-chips').addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button || state.category === button.dataset.category) return;
    state.category = button.dataset.category;
    state.query = '';
    $('search-input').value = '';
    renderChips();
    scrollToGrid();
    load(true);
  });

  const searchNow = () => {
    const q = $('search-input').value.trim();
    if (q === state.query) return;
    state.query = q;
    load(true);
  };
  $('search-input').addEventListener('input', debounce(searchNow, 400));
  $('search-form').addEventListener('submit', (event) => {
    event.preventDefault();
    searchNow();
  });

  // ---------------------------------------------------------------- list
  async function load(reset) {
    if (!reset && (state.loading || !state.hasMore)) return;
    const request = ++state.request; // newer searches win over older ones
    state.loading = true;
    more.classList.add('hidden');
    // Cards written in at build time stay on screen until fresh data arrives.
    const keepPrerendered = reset && grid.dataset.prerendered === '1';
    delete grid.dataset.prerendered;
    if (reset) {
      state.page = 0;
      state.items.clear();
    }
    if (reset && !keepPrerendered) {
      grid.innerHTML = Array.from({ length: 8 }, () => '<div class="aspect-[4/5] rounded-2xl bg-slate-200 animate-pulse"></div>').join('');
    }
    showStatus('');

    try {
      const data = await apiGet(cfg.listPath, {
        category: state.category,
        query: state.query,
        page: state.page + 1,
        per_page: PER_PAGE,
      });
      if (request !== state.request) return;
      const items = data[cfg.listKey];
      if (reset) grid.innerHTML = '';
      items.forEach((item) => state.items.set(item.id, item));
      grid.insertAdjacentHTML('beforeend', items.map(cfg.card).join(''));
      cfg.afterRender?.(grid, items);
      state.page = data.page;
      state.hasMore = data.has_more;
      more.classList.toggle('hidden', !state.hasMore);
      renderHeading();
      if (reset && items.length === 0) {
        showStatus(state.query || state.category
          ? `Nothing found${state.query ? ` for “${esc(state.query)}”` : ''}. Try another word or category.`
          : cfg.emptyText);
      }
    } catch (error) {
      if (request !== state.request) return;
      if (reset && keepPrerendered) return; // offline: the build-time cards are still useful
      if (reset) grid.innerHTML = '';
      showStatus(`${esc(error.message)} <button type="button" id="retry" class="underline font-bold ml-1">Try again</button>`);
      $('retry')?.addEventListener('click', () => load(reset || state.page === 0));
    } finally {
      if (request === state.request) state.loading = false;
    }
  }

  more.addEventListener('click', () => load(false));

  // ---------------------------------------------------------------- popup
  function openItem(item) {
    cfg.fillDialog(item);
    const url = new URL(location.href);
    url.searchParams.set('id', item.id);
    history.replaceState(null, '', url);
    if (!dialog.open) dialog.showModal();
  }

  async function openById(id) {
    const item = state.items.get(id);
    if (item) return openItem(item);
    try {
      const data = await apiGet(`${cfg.listPath}/${encodeURIComponent(id)}`);
      openItem(data[cfg.oneKey]);
    } catch (error) {
      const url = new URL(location.href);
      url.searchParams.delete('id');
      history.replaceState(null, '', url);
      if (error.status === 404) showStatus('That item is no longer available. Here are the latest ones.');
    }
  }

  grid.addEventListener('click', (event) => {
    if (event.target.closest('[data-no-open]')) return;
    const card = event.target.closest('[data-open]');
    if (!card) return;
    // Cards are links to the item's own page; Ctrl/⌘-click or middle-click still opens it.
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button > 0) return;
    event.preventDefault();
    openById(card.dataset.open);
  });

  dialog.addEventListener('close', () => {
    const url = new URL(location.href);
    url.searchParams.delete('id');
    history.replaceState(null, '', url);
  });
  $('dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close(); // click outside the box
  });

  // ---------------------------------------------------------------- start
  loadCategories();
  load(true);
  const id = new URL(location.href).searchParams.get('id');
  if (id && /^[0-9a-f-]{36}$/i.test(id)) openById(id);
}
