/**
 * Public mehndi gallery on paraspur.com. Read-only: only published designs,
 * active categories and published tutorials are readable (firestore.rules).
 */
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from 'firebase/firestore';

import { db, esc, safeUrl, searchTokenFor } from './firebase.js';

const PAGE_SIZE = 24;
const TUTORIAL_TABS = [
  ['', 'All'],
  ['beginner', 'Beginner'],
  ['simple', 'Simple'],
  ['arabic', 'Arabic'],
  ['bridal', 'Bridal'],
  ['advanced', 'Advanced'],
];

const $ = (id) => document.getElementById(id);
const state = { categoryId: '', search: '', cursor: null, categories: new Map(), designs: new Map() };

function chip(label, active, attrs) {
  const base = 'shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition';
  const look = active
    ? 'bg-[#651F2B] text-white border-[#651F2B]'
    : 'bg-white text-slate-600 border-slate-200 hover:border-[#651F2B]';
  return `<button type="button" class="${base} ${look}" ${attrs}>${esc(label)}</button>`;
}

function showStatus(id, text) {
  const el = $(id);
  el.textContent = text;
  el.classList.toggle('hidden', !text);
}

// ---------------------------------------------------------------- categories
async function loadCategories() {
  try {
    const snap = await getDocs(query(collection(db, 'categories'), where('isActive', '==', true), orderBy('order', 'asc')));
    snap.forEach((d) => state.categories.set(d.id, d.data().name ?? d.id));
  } catch (error) {
    console.warn('categories', error);
  }
  renderChips();
}

function renderChips() {
  const all = [['', 'All'], ...state.categories];
  $('category-chips').innerHTML = all
    .map(([id, name]) => chip(name, !state.search && state.categoryId === id, `data-category="${esc(id)}" role="tab"`))
    .join('');
}

$('category-chips').addEventListener('click', (event) => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  state.categoryId = button.dataset.category;
  state.search = '';
  $('search-input').value = '';
  renderChips();
  loadDesigns(true);
});

$('search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  state.search = $('search-input').value.trim();
  state.categoryId = '';
  renderChips();
  loadDesigns(true);
});

// ---------------------------------------------------------------- designs
async function loadDesigns(reset) {
  if (reset) {
    state.cursor = null;
    state.designs.clear();
    $('design-grid').innerHTML = '';
  }
  showStatus('design-status', 'Loading designs…');
  $('load-more').classList.add('hidden');

  // Search runs across all categories (keeps queries on existing indexes).
  const constraints = [where('status', '==', 'published')];
  const token = state.search ? searchTokenFor(state.search) : null;
  if (token) constraints.push(where('keywords', 'array-contains', token));
  else if (state.categoryId) constraints.push(where('categoryId', '==', state.categoryId));
  constraints.push(orderBy('createdAt', 'desc'));
  if (state.cursor) constraints.push(startAfter(state.cursor));
  constraints.push(limit(PAGE_SIZE));

  try {
    const snap = await getDocs(query(collection(db, 'designs'), ...constraints));
    const html = snap.docs
      .map((d) => {
        const design = { id: d.id, ...d.data() };
        state.designs.set(d.id, design);
        const thumb = safeUrl(design.thumbnailUrl || design.imageUrl);
        if (!thumb) return '';
        return `
          <button type="button" data-design="${esc(d.id)}" class="group text-left bg-white rounded-2xl overflow-hidden border border-slate-200 hover:shadow-lg transition">
            <img src="${thumb}" alt="${esc(design.title)}" loading="lazy" class="w-full aspect-[4/5] object-cover bg-slate-100 group-hover:scale-[1.02] transition">
            <div class="p-3">
              <p class="text-sm font-bold text-slate-900 line-clamp-1">${esc(design.title)}</p>
              <p class="text-[11px] font-semibold uppercase tracking-wider text-[#9C7A3C]">${esc(state.categories.get(design.categoryId) ?? '')}</p>
            </div>
          </button>`;
      })
      .join('');
    $('design-grid').insertAdjacentHTML('beforeend', html);
    state.cursor = snap.docs.length === PAGE_SIZE ? snap.docs[snap.docs.length - 1] : null;
    $('load-more').classList.toggle('hidden', !state.cursor);
    showStatus('design-status', state.designs.size ? '' : state.search ? `No designs found for “${state.search}”.` : 'No designs here yet.');
  } catch (error) {
    console.warn('designs', error);
    showStatus('design-status', 'Couldn’t load designs right now. Please try again later.');
  }
}

$('load-more').addEventListener('click', () => loadDesigns(false));

$('design-grid').addEventListener('click', (event) => {
  const card = event.target.closest('[data-design]');
  const design = card && state.designs.get(card.dataset.design);
  if (!design) return;
  $('dialog-image').src = safeUrl(design.imageUrl) || safeUrl(design.thumbnailUrl);
  $('dialog-image').alt = design.title ?? '';
  $('dialog-title').textContent = design.title ?? '';
  $('dialog-meta').textContent = [state.categories.get(design.categoryId), design.authorName ? `by ${design.authorName}` : '']
    .filter(Boolean)
    .join(' · ');
  $('dialog-description').textContent = design.description ?? '';
  $('design-dialog').showModal();
});
$('dialog-close').addEventListener('click', () => $('design-dialog').close());
$('design-dialog').addEventListener('click', (event) => {
  if (event.target === $('design-dialog')) $('design-dialog').close();
});

// ---------------------------------------------------------------- tutorials
let tutorials = [];
let tutorialTab = '';

async function loadTutorials() {
  showStatus('tutorial-status', 'Loading tutorials…');
  try {
    const snap = await getDocs(query(collection(db, 'tutorials'), where('status', '==', 'published'), orderBy('order', 'asc')));
    tutorials = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderTutorials();
  } catch (error) {
    console.warn('tutorials', error);
    showStatus('tutorial-status', 'Couldn’t load tutorials right now. Please try again later.');
  }
}

function renderTutorials() {
  $('tutorial-tabs').innerHTML = TUTORIAL_TABS.map(([id, label]) => chip(label, tutorialTab === id, `data-tab="${id}"`)).join('');
  const list = tutorials.filter((t) => !tutorialTab || t.category === tutorialTab);
  $('tutorial-grid').innerHTML = list
    .map((t) => {
      const id = /^[\w-]{11}$/.test(t.youtubeId ?? '') ? t.youtubeId : '';
      if (!id) return '';
      return `
        <article class="bg-white rounded-2xl overflow-hidden border border-slate-200">
          <div class="relative aspect-video bg-slate-900" data-video="${id}">
            <button type="button" class="absolute inset-0 w-full h-full group" aria-label="Play ${esc(t.title)}">
              <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" class="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition">
              <span class="absolute inset-0 m-auto w-14 h-14 rounded-full bg-[#651F2B]/90 text-white text-2xl flex items-center justify-center">▶</span>
            </button>
          </div>
          <div class="p-4">
            <p class="font-bold text-slate-900 line-clamp-2">${esc(t.title)}</p>
            <p class="text-[11px] font-semibold uppercase tracking-wider text-[#9C7A3C] mt-1">${esc(t.difficulty ?? '')} · ${Number(t.durationMinutes) || 0} min</p>
          </div>
        </article>`;
    })
    .join('');
  showStatus('tutorial-status', list.length ? '' : 'No tutorials here yet.');
}

$('tutorial-tabs').addEventListener('click', (event) => {
  const tab = event.target.closest('[data-tab]');
  if (!tab) return;
  tutorialTab = tab.dataset.tab;
  renderTutorials();
});

// Load the YouTube player only when someone presses play (privacy-friendly, faster page).
$('tutorial-grid').addEventListener('click', (event) => {
  const box = event.target.closest('[data-video]');
  if (!box || box.querySelector('iframe')) return;
  box.innerHTML = `<iframe class="absolute inset-0 w-full h-full" src="https://www.youtube-nocookie.com/embed/${box.dataset.video}?autoplay=1&rel=0" title="Mehndi tutorial" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
});

loadCategories().then(() => loadDesigns(true));
loadTutorials();
