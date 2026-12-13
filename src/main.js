import './style.css';
import { Header, Footer, AdBanner, mobileBottomNav } from './components/layout.js';
import { startAppPrompt } from './app-prompt.js';

// Global AdSense Injector
const adsenseScript = document.createElement('script');
adsenseScript.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3476842786908483";
adsenseScript.async = true;
adsenseScript.crossOrigin = "anonymous";
document.head.appendChild(adsenseScript);

document.addEventListener('DOMContentLoaded', () => {
  const headerContainer = document.querySelector('#header-container');
  const footerContainer = document.querySelector('#footer-container');

  // Fix for GitHub Pages subfolder 404s
  const hostname = window.location.hostname;
  const pathname = window.location.pathname;
  const isGitHubPages = hostname.includes('github.io') || pathname.includes('/paraspur/');
  const repoName = '/paraspur';
  const basePath = isGitHubPages && pathname.includes(repoName) ? repoName : '';

  const processLinks = (html) => {
    if (!basePath) return html;
    // Replace absolute links with repo-relative links
    return html.replace(/href="\/(?!http|https|#)/g, `href="${basePath}/`);
  };

  if (headerContainer) headerContainer.innerHTML = processLinks(Header + AdBanner);
  if (footerContainer) footerContainer.innerHTML = processLinks(Footer);

  // Inject Mobile Bottom Navigation Bar directly into document.body
  document.body.insertAdjacentHTML('beforeend', processLinks(mobileBottomNav(basePath ? pathname.slice(basePath.length) || '/' : pathname)));
  startAppPrompt();

  // Global Link Fixer for all other links in the document
  if (isGitHubPages) {
    document.querySelectorAll('a[href^="/"]').forEach(link => {
      const currentHref = link.getAttribute('href');
      if (currentHref.startsWith('/') && !currentHref.startsWith(repoName)) {
        link.setAttribute('href', repoName + currentHref);
      }
    });
    
    // Also fix images if they have absolute paths
    document.querySelectorAll('img[src^="/"]').forEach(img => {
      const currentSrc = img.getAttribute('src');
      if (currentSrc.startsWith('/') && !currentSrc.startsWith(repoName)) {
        img.setAttribute('src', repoName + currentSrc);
      }
    });
  }

  // Mobile menu drawer toggle & touch controls
  const mobileMenuBtn = document.querySelector('#mobile-menu-btn');
  const bottomNavMenuBtn = document.querySelector('#bottom-nav-menu-btn');
  const mobileMenuCloseBtn = document.querySelector('#mobile-menu-close-btn');
  const mobileMenu = document.querySelector('#mobile-menu');

  const toggleMobileMenu = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (mobileMenu) {
      mobileMenu.classList.toggle('hidden');
      if (!mobileMenu.classList.contains('hidden')) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const bindToggle = (btn) => {
    if (!btn) return;
    btn.addEventListener('click', toggleMobileMenu);
    btn.addEventListener('touchend', toggleMobileMenu);
  };

  bindToggle(mobileMenuBtn);
  bindToggle(bottomNavMenuBtn);

  if (mobileMenuCloseBtn) {
    const closeMenu = (e) => {
      if (e) e.preventDefault();
      if (mobileMenu) mobileMenu.classList.add('hidden');
    };
    mobileMenuCloseBtn.addEventListener('click', closeMenu);
    mobileMenuCloseBtn.addEventListener('touchend', closeMenu);
  }

  // Close mobile drawer when any link inside it is clicked/tapped
  if (mobileMenu) {
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => mobileMenu.classList.add('hidden'));
    });
  }

  // Highlight the header menu for the current section (data-nav lists path prefixes)
  const sitePath = basePath ? pathname.slice(basePath.length) || '/' : pathname;
  document.querySelectorAll('header [data-nav]').forEach((el) => {
    const prefixes = el.getAttribute('data-nav').split(' ');
    const hit = prefixes.some((p) => (p === '/' ? sitePath === '/' || sitePath === '/index.html' : sitePath.startsWith(p)));
    if (hit) el.classList.add('is-active');
  });

  // Header dropdowns: tap/click toggles them (touch screens have no hover)
  const dropdowns = document.querySelectorAll('header [data-nav] > button[aria-haspopup]');
  const closeDropdowns = (except) => dropdowns.forEach((b) => {
    if (b === except) return;
    b.parentElement.classList.remove('is-open');
    b.setAttribute('aria-expanded', 'false');
  });
  dropdowns.forEach((btn) => btn.addEventListener('click', (e) => {
    e.stopPropagation();
    closeDropdowns(btn);
    const open = btn.parentElement.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', String(open));
  }));
  document.addEventListener('click', (e) => { if (!e.target.closest('header [data-nav]')) closeDropdowns(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDropdowns(); });

  // Active state highlighter for Mobile Bottom Navigation. Section bars (AI prompts,
  // mehndi, wedding) mark the item whose link matches the address; pages that change
  // the address without reloading (aiprompt/prompts.js) fire "bottomnav:update".
  const markBottomNav = () => {
    const path = basePath ? location.pathname.slice(basePath.length) || '/' : location.pathname;
    const here = path + location.search;
    const items = [...document.querySelectorAll('[data-bottom-nav]')];
    const sectionItems = items.filter((i) => i.dataset.activeColor);
    // Best match: same path and query, else same path and no query on the link.
    const exact = sectionItems.find((i) => new URL(i.href, location.origin).pathname + new URL(i.href, location.origin).search === here);
    const loose = exact || sectionItems.find((i) => {
      const u = new URL(i.href, location.origin);
      return u.origin === location.origin && u.pathname === path && !u.search && !/[?&](sort|q|category|liked)=/.test(location.search);
    });
    items.forEach((item) => {
      const key = item.getAttribute('data-bottom-nav');
      if (key === 'market' || key === 'mandi' || key === 'menu') return; // always in their own colour
      let isActive = false;
      if (item.dataset.activeColor) {
        isActive = item === loose;
      } else if (key === 'home') {
        isActive = path === '/' || path === '/index.html';
      } else if (key === 'directory') {
        isActive = path.includes('/directory/') || path.includes('/villages/');
      }
      const color = item.dataset.activeColor || 'text-primary-600';
      item.classList.toggle('text-slate-500', !isActive);
      item.classList.toggle(color, isActive);
      item.classList.toggle('font-black', isActive);
      if (isActive) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
  };
  markBottomNav();
  document.addEventListener('bottomnav:update', markBottomNav);

  // Smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      document.querySelector(this.getAttribute('href')).scrollIntoView({
        behavior: 'smooth'
      });
    });
  });

  // Mobile search toggle
  const mobileSearchBtn = document.querySelector('#mobile-search-btn');
  const mobileSearchBar = document.querySelector('#mobile-search-bar');
  if (mobileSearchBtn && mobileSearchBar) {
    mobileSearchBtn.addEventListener('click', () => {
      mobileSearchBar.classList.toggle('hidden');
      const input = mobileSearchBar.querySelector('input');
      if (!mobileSearchBar.classList.contains('hidden')) {
        input.focus();
      }
    });
  }

  // Search Logic
  const categoryColors = {
    'Blog':      { bg: 'bg-amber-50',    text: 'text-amber-700'  },
    'Education': { bg: 'bg-blue-50',     text: 'text-blue-700'    },
    'Health':    { bg: 'bg-green-50',    text: 'text-green-700'   },
    'Jobs':      { bg: 'bg-orange-50',   text: 'text-orange-700'  },
    'News':      { bg: 'bg-red-50',      text: 'text-red-700'     },
    'Village':   { bg: 'bg-teal-50',     text: 'text-teal-700'    },
    'Info':      { bg: 'bg-slate-100',   text: 'text-slate-600'   },
    'Guide':     { bg: 'bg-purple-50',   text: 'text-purple-700'  },
    'General':   { bg: 'bg-primary-50',  text: 'text-primary-700' },
    'Directory': { bg: 'bg-primary-50',  text: 'text-primary-700' },
  };

  const highlight = (text, query) => {
    if (!query) return text;
    const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(re, '<mark class="bg-primary-100 text-primary-900 rounded px-0.5">$1</mark>');
  };

  const initSearch = async () => {
    const searchPairs = [
      {
        input: document.querySelector('#global-search-input'),
        results: document.querySelector('#search-results'),
        list: document.querySelector('#search-results-list'),
        root: document.querySelector('#search-root')
      },
      {
        // Big search box on the home page hero
        input: document.querySelector('#hero-search-input'),
        results: document.querySelector('#hero-search-results'),
        list: document.querySelector('#hero-search-results-list'),
        root: document.querySelector('#hero-search-root')
      }
    ];
    
    const activePairs = searchPairs.filter(p => p.input && p.results && p.list);
    if (activePairs.length === 0) return;

    let index = [];
    try {
      const response = await fetch(`${basePath}/search-index.json`);
      index = await response.json();
    } catch (err) {
      console.error('Failed to load search index', err);
    }

    activePairs.forEach(pair => {
      let activeIndex = -1;

      const getItems = () => pair.list.querySelectorAll('a[data-result]');

      const setActive = (i) => {
        const items = getItems();
        items.forEach((el, idx) => {
          if (idx === i) {
            el.classList.add('bg-primary-50');
            el.classList.remove('hover:bg-slate-50');
          } else {
            el.classList.remove('bg-primary-50');
            el.classList.add('hover:bg-slate-50');
          }
        });
        activeIndex = i;
      };

      const showResults = (matches, query) => {
        if (matches.length === 0) {
          pair.list.innerHTML = `
            <div class="px-4 py-6 text-center">
              <p class="text-sm font-semibold text-slate-500">No results for "<span class="text-slate-800">${query}</span>"</p>
              <p class="text-xs text-slate-400 mt-1">Try searching for villages, schools, hospitals, or blogs</p>
            </div>`;
          pair.results.classList.remove('hidden');
          return;
        }

        const col = (cat) => categoryColors[cat] || categoryColors['Directory'];
        pair.list.innerHTML = matches.map((item, i) => `
          <a data-result="${i}" href="${item.url}" class="flex items-start px-4 py-3 hover:bg-slate-50 transition border-b border-slate-50 last:border-none group">
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2 mb-0.5">
                <span class="text-xs font-bold text-slate-900 truncate">${highlight(item.title, query)}</span>
                <span class="flex-shrink-0 text-[9px] font-black uppercase tracking-widest ${col(item.category).text} ${col(item.category).bg} px-2 py-0.5 rounded-full">${item.category}</span>
              </div>
              ${item.description ? `<span class="text-[10px] text-slate-400 line-clamp-1">${item.description}</span>` : ''}
            </div>
            <svg class="w-3 h-3 text-slate-300 group-hover:text-primary-500 flex-shrink-0 ml-2 mt-1 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>
          </a>
        `).join('') + `
          <div class="px-4 py-2 border-t border-slate-100 bg-slate-50">
            <a href="/blog/index.html" class="text-[10px] font-black text-primary-600 hover:text-primary-800 uppercase tracking-widest transition">
              Browse all articles →
            </a>
          </div>`;
        
        pair.results.classList.remove('hidden');
        activeIndex = -1;
      };

      pair.input.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        activeIndex = -1;
        if (query.length < 2) {
          pair.results.classList.add('hidden');
          return;
        }

        const matches = index.filter(item =>
          item.title.toLowerCase().includes(query) ||
          item.keywords.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query) ||
          (item.description && item.description.toLowerCase().includes(query))
        ).slice(0, 8);

        showResults(matches, query);
      });

      pair.input.closest('form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const first = getItems()[Math.max(activeIndex, 0)];
        if (first) first.click();
        else pair.input.dispatchEvent(new Event('input'));
      });

      // Keyboard navigation
      pair.input.addEventListener('keydown', (e) => {
        const items = getItems();
        if (!items.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActive(Math.min(activeIndex + 1, items.length - 1));
          items[activeIndex]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActive(Math.max(activeIndex - 1, 0));
          items[activeIndex]?.scrollIntoView({ block: 'nearest' });
        } else if (e.key === 'Enter' && activeIndex >= 0) {
          e.preventDefault();
          items[activeIndex]?.click();
        }
      });

      // Close on outside click
      document.addEventListener('click', (e) => {
        if (pair.root && !pair.root.contains(e.target) && e.target !== pair.input) {
          pair.results.classList.add('hidden');
        }
      });

      // Focus: show last results again if input has value
      pair.input.addEventListener('focus', () => {
        if (pair.input.value.trim().length >= 2) {
          pair.results.classList.remove('hidden');
        }
      });
    });

    // ESC to close all
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        activePairs.forEach(pair => {
          pair.results.classList.add('hidden');
          pair.input.blur();
        });
        if (mobileSearchBar) mobileSearchBar.classList.add('hidden');
      }
    });
  };

  initSearch();
});
