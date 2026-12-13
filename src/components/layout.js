// ---------------------------------------------------------------- header helpers
const caret = '<svg class="w-3 h-3 transition-transform group-hover:rotate-180 group-focus-within:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M19 9l-7 7-7-7"/></svg>';

/** A desktop menu with a dropdown. items: [href, emoji, label, hindi?] */
const menu = (label, match, items, wide = false) => `
      <div class="relative group" data-nav="${match}">
        <button type="button" class="nav-link flex items-center gap-1" aria-haspopup="true" aria-expanded="false">${label} ${caret}</button>
        <div class="nav-drop absolute top-full left-1/2 -translate-x-1/2 pt-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition duration-150 z-50">
          <div class="${wide ? 'w-[520px] grid grid-cols-2' : 'w-72'} gap-x-1 p-2 bg-white rounded-2xl shadow-2xl ring-1 ring-slate-900/5 max-h-[75vh] overflow-y-auto custom-scrollbar">
            ${items.map(([href, emoji, text, hi]) => `<a href="${href}" class="flex items-start gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary-50 transition"><span class="text-lg leading-none mt-0.5">${emoji}</span><span><span class="block text-[13px] font-semibold text-slate-800">${text}</span>${hi ? `<span class="block text-[11px] text-slate-500" lang="hi">${hi}</span>` : ''}</span></a>`).join('')}
          </div>
        </div>
      </div>`;

const DIRECTORY = [
  ['/directory/schools.html', '🏫', 'Schools', 'स्कूल'],
  ['/directory/hospitals.html', '🏥', 'Hospitals & CHC', 'अस्पताल'],
  ['/directory/colleges.html', '🎓', 'Colleges & Institutes', 'कॉलेज'],
  ['/directory/banks.html', '🏦', 'Banks & ATMs', 'बैंक'],
  ['/paraspur-market.html', '🛍️', 'Paraspur Market Guide', 'परसपुर बाज़ार'],
  ['/directory/businesses.html', '🏪', 'Shops & Services', 'दुकानें'],
  ['/directory/restaurants-paraspur.html', '🍛', 'Restaurants & Food', 'खाना'],
  ['/directory/best-beauty-parlour-in-paraspur.html', '💄', 'Beauty Parlours', 'ब्यूटी पार्लर'],
  ['/directory/wedding-photographers-paraspur.html', '📸', 'Photographers', 'फोटोग्राफर'],
  ['/directory/dulhan-bridal-package-paraspur.html', '👰', 'Wedding Booking', 'दुल्हन पैकेज बुकिंग'],
  ['/directory/libraries.html', '📚', 'Libraries & Study Centres', 'लाइब्रेरी'],
  ['/directory/temples.html', '🛕', 'Temples & Heritage', 'मंदिर'],
  ['/directory/jobs.html', '💼', 'Local Jobs', 'नौकरी'],
  ['/directory/government-jobs.html', '🏛️', 'Govt Jobs & Exams', 'सरकारी नौकरी'],
  ['/villages/index.html', '🏡', 'All 91 Villages', 'गाँव और ग्राम पंचायत'],
];
const AGRICULTURE = [
  ['/agriculture/mandi-bhav.html', '📈', 'Today’s Mandi Bhav', 'आज का मंडी भाव'],
  ['/agriculture/index.html', '🌾', 'Agriculture Hub', 'कृषि केंद्र'],
  ['/agriculture/seeds-gonda.html', '🌱', 'Seeds & Farming Guide', 'बीज और खेती'],
  ['/agriculture/farm-equipment-paraspur.html', '🚜', 'Farm Equipment – Paraspur', 'कृषि यंत्र'],
  ['/agriculture/farm-equipment-gonda.html', '🛠️', 'Farm Equipment – Gonda'],
  ['/directory/agriculture.html', '📍', 'Kisan Sewa Kendra & Fertiliser', 'खाद-बीज की दुकानें'],
];
const MEHNDI = [
  ['/mehndi/design/', '🖐️', 'Mehndi Design Gallery', 'मेहंदी डिज़ाइन'],
  ['/mehndi/', '▶️', 'Designs & Tutorials', 'मेहंदी सीखें'],
  ['/directory/mehndi-artist-in-paraspur.html', '📅', 'Book a Mehndi Artist', 'मेहंदी आर्टिस्ट बुकिंग'],
  ['/directory/bridal-makeup-in-paraspur.html', '💄', 'Bridal Makeup in Paraspur', 'दुल्हन मेकअप'],
  ['/directory/dulhan-bridal-package-paraspur.html', '👰', 'Dulhan Package', 'दुल्हन पैकेज'],
  ['/directory/wedding-shopping-in-paraspur.html', '🛒', 'Wedding Shopping', 'शादी की खरीदारी'],
];
const AI_PROMPTS = [
  ['/aiprompt/', '✨', 'Browse AI Photo Prompts', 'एआई फोटो प्रॉम्प्ट'],
  ['https://play.google.com/store/apps/details?id=com.trendingaiprompt.app', '📱', 'Get the Android App', 'ऐप डाउनलोड करें'],
];
const NEWS = [
  ['/info/news.html', '📰', 'Local News', 'ताज़ा खबरें'],
  ['/blog/index.html', '✍️', 'Blogs & Guides', 'ब्लॉग'],
  ['/gonda/index.html', '🗺️', 'Gonda District Guide', 'गोंडा जिला'],
  ['/lucknow/index.html', '🏛️', 'Lucknow Guide', 'लखनऊ'],
  ['/info/history.html', '📜', 'History of Paraspur', 'इतिहास'],
];

const logo = `
    <a href="/" class="flex items-center gap-2.5 shrink-0" aria-label="Paraspur.com home">
      <svg viewBox="0 0 48 48" class="w-11 h-11" aria-hidden="true">
        <defs><clipPath id="pp-logo"><circle cx="24" cy="24" r="21"/></clipPath></defs>
        <circle cx="24" cy="24" r="23" fill="#fff" stroke="#1f5c34" stroke-width="2"/>
        <g clip-path="url(#pp-logo)">
          <rect width="48" height="48" fill="#fff4e0"/>
          <circle cx="24" cy="25" r="9" fill="#f97e07"/>
          <path d="M0 29c8-5 16-5 24 0s16 5 24 0v19H0z" fill="#3aaa55"/>
          <path d="M0 35c8-4 16-4 24 0s16 4 24 0v13H0z" fill="#235730"/>
          <path d="M6 41c6-3 12-3 18 0M24 41c6-3 12-3 18 0" stroke="#5ecd7a" stroke-width="1.4" fill="none"/>
        </g>
      </svg>
      <span class="leading-none">
        <span class="block text-[22px] font-display font-black tracking-tight text-secondary-800">PARASPUR</span>
        <span class="block text-[10px] font-semibold italic text-slate-500 mt-0.5">Your town. Your people. Your place.</span>
      </span>
    </a>`;

export const Header = `
<header class="sticky top-0 z-50 w-full bg-white border-b border-slate-200/80">
  <div class="container mx-auto px-4 h-[72px] flex items-center justify-between gap-4">
    ${logo}
    <nav class="hidden lg:flex items-center gap-1 xl:gap-3" aria-label="Main">
      <a href="/" class="nav-link" data-nav="/">Explore</a>
      ${menu('Directory', '/directory/ /villages/ /paraspur-market', DIRECTORY, true)}
      ${menu('Agriculture', '/agriculture/', AGRICULTURE)}
      ${menu('Mehndi', '/mehndi/', MEHNDI)}
      ${menu('AI Prompts', '/aiprompt/', AI_PROMPTS)}
      ${menu('News', '/info/ /blog/ /gonda/ /lucknow/', NEWS)}
    </nav>
    <div class="flex items-center gap-2">
      <button id="mobile-search-btn" type="button" class="p-2.5 text-slate-600 bg-slate-100 rounded-xl hover:bg-secondary-50 hover:text-secondary-700 transition" aria-label="Search" aria-controls="mobile-search-bar">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
      </button>
      <a href="/contact.html?topic=listing" class="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 bg-secondary-800 text-white text-[13px] font-bold rounded-xl hover:bg-secondary-900 transition shadow-sm">
        <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 11v4h-2v-4H7v-2h4V7h2v4h4v2h-4z"/></svg>
        Add a Listing
      </a>
      <button id="mobile-menu-btn" type="button" class="p-2.5 text-slate-600 bg-slate-100 rounded-xl lg:hidden hover:bg-secondary-50 hover:text-secondary-700 transition" aria-label="Menu" aria-controls="mobile-menu">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 6h16M4 12h16m-7 6h7"/></svg>
      </button>
    </div>
  </div>

  <!-- Search (all screen sizes) -->
  <div id="mobile-search-bar" class="hidden bg-white border-t border-slate-100 py-4">
    <div class="container mx-auto px-4 max-w-2xl relative" id="search-root">
      <input type="search" id="global-search-input" placeholder="Search schools, hospitals, villages, mandi… / खोजें" autocomplete="off"
        class="w-full h-12 pl-11 pr-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-secondary-600/20 focus:bg-white" aria-label="Search Paraspur.com">
      <span class="absolute left-8 top-1/2 -translate-y-1/2 text-slate-400">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
      </span>
      <div id="search-results" class="absolute top-full left-4 right-4 mt-2 bg-white border border-slate-100 shadow-2xl rounded-2xl overflow-hidden hidden z-[100]">
        <div class="py-2" id="search-results-list"></div>
      </div>
    </div>
  </div>

  <!-- Mobile Menu Drawer -->
  <div id="mobile-menu" class="hidden lg:hidden bg-white border-t border-slate-100 fixed inset-x-0 top-[72px] bottom-16 md:bottom-0 z-[9998] overflow-y-auto shadow-2xl animate-in slide-in-from-top duration-300">
    <div class="p-5 space-y-6">
      
      <!-- Drawer Header Bar -->
      <div class="flex items-center justify-between border-b border-slate-100 pb-3">
        <span class="text-xs font-black text-slate-400 uppercase tracking-widest">Navigation Menu</span>
        <button id="mobile-menu-close-btn" class="p-2 text-slate-400 hover:text-slate-700 bg-slate-100 rounded-full transition">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>

      <!-- Quick Action Shortcuts -->
      <div class="bg-gradient-to-br from-primary-50 to-primary-100/50 p-4 rounded-2xl border border-primary-200/60 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-black text-primary-800 uppercase tracking-wider flex items-center gap-1.5">
            <span>⭐</span> Essential Local Hubs
          </span>
          <span class="text-[9px] font-black bg-primary-600 text-white px-2 py-0.5 rounded-full uppercase">VERIFIED</span>
        </div>
        <div class="grid grid-cols-2 gap-2 text-xs font-bold text-slate-800">
          <a href="/paraspur-market.html" class="p-2.5 bg-white rounded-xl shadow-sm border border-primary-100 hover:text-primary-600 transition flex items-center justify-between"><span>🛍️ Market Guide</span> <span>→</span></a>
          <a href="/agriculture/mandi-bhav.html" class="p-2.5 bg-white rounded-xl shadow-sm border border-primary-100 hover:text-green-600 transition flex items-center justify-between"><span>🌾 Mandi Rates</span> <span>→</span></a>
          <a href="/directory/hospitals.html" class="p-2.5 bg-white rounded-xl shadow-sm border border-primary-100 hover:text-red-600 transition flex items-center justify-between"><span>🏥 CHC & Doctors</span> <span>→</span></a>
          <a href="/directory/temples.html" class="p-2.5 bg-white rounded-xl shadow-sm border border-primary-100 hover:text-amber-600 transition flex items-center justify-between"><span>🛕 Sukarkhet Paska</span> <span>→</span></a>
        </div>
      </div>

      <!-- Directories Section -->
      <div class="space-y-3">
        <span class="text-xs font-black text-slate-400 uppercase tracking-widest block">Paraspur Directory</span>
        <div class="grid grid-cols-2 gap-2 text-xs font-semibold text-slate-700">
          <a href="/directory/schools.html" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>🏫</span> Schools</a>
          <a href="/directory/hospitals.html" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>🏥</span> Hospitals</a>
          <a href="/directory/colleges.html" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>🎓</span> Colleges</a>
          <a href="/directory/banks.html" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>🏦</span> Banks & ATMs</a>
          <a href="/directory/libraries.html" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>📚</span> Libraries</a>
          <a href="/directory/businesses.html" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>🛍️</span> Shops & Bazar</a>
          <a href="/directory/agriculture.html" class="p-3 bg-slate-50 rounded-xl hover:bg-green-50 hover:text-green-600 transition flex items-center gap-2"><span>🌾</span> Agriculture</a>
          <a href="/villages/index.html" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>🏡</span> Villages Guide</a>
          <a href="/mehndi/design/" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>🖐️</span> Mehndi Designs</a>
          <a href="/aiprompt/" class="p-3 bg-slate-50 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition flex items-center gap-2"><span>✨</span> AI Prompts</a>
        </div>
      </div>

      <!-- Regional & Guides -->
      <div class="space-y-3">
        <span class="text-xs font-black text-slate-400 uppercase tracking-widest block">Regional Guides</span>
        <div class="grid grid-cols-2 gap-2 text-xs font-bold">
          <a href="/gonda/index.html" class="p-3 bg-primary-50 text-primary-700 rounded-xl hover:bg-primary-100 transition flex items-center justify-between"><span>Gonda Guide</span> <span>→</span></a>
          <a href="/blog/tulsidas-ayodhya-paraspur-connection.html" class="p-3 bg-amber-50 text-amber-700 rounded-xl hover:bg-amber-100 transition flex items-center justify-between"><span>Tulsidas History</span> <span>→</span></a>
          <a href="/directory/government-jobs.html" class="p-3 bg-slate-100 text-slate-900 rounded-xl hover:bg-slate-200 transition flex items-center justify-between col-span-2"><span>Govt Jobs & Alerts</span> <span>→</span></a>
        </div>
      </div>

      <!-- Info & News -->
      <div class="border-t border-slate-100 pt-4 flex items-center justify-between text-xs font-bold text-slate-600">
        <a href="/info/news.html" class="hover:text-primary-600">Local News</a>
        <a href="/info/history.html" class="hover:text-primary-600">History</a>
        <a href="/info/pin-code.html" class="hover:text-primary-600">Pin Code</a>
        <a href="/contact.html" class="text-primary-600 hover:underline">Contact</a>
      </div>
      <a href="/contact.html?topic=listing" class="block w-full py-3 text-center bg-secondary-800 text-white text-sm font-bold rounded-xl hover:bg-secondary-900 transition">+ Add a Listing <span class="font-semibold opacity-80" lang="hi">· अपनी दुकान जोड़ें</span></a>

    </div>
  </div>
</header>
`;

const DEFAULT_BOTTOM_NAV = `
<nav id="mobile-bottom-nav" class="fixed bottom-0 left-0 right-0 z-[9999] bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-2xl md:hidden px-2 py-1 flex items-center justify-around pointer-events-auto touch-manipulation">
  <a href="/" data-bottom-nav="home" class="flex flex-col items-center justify-center w-full py-1 text-slate-500 hover:text-primary-600 transition group">
    <svg class="w-5 h-5 mb-0.5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
    <span class="text-[10px] font-bold tracking-tight">Home</span>
  </a>

  <a href="/directory/schools.html" data-bottom-nav="directory" class="flex flex-col items-center justify-center w-full py-1 text-slate-500 hover:text-primary-600 transition group">
    <svg class="w-5 h-5 mb-0.5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
    <span class="text-[10px] font-bold tracking-tight">Directory</span>
  </a>

  <a href="/paraspur-market.html" data-bottom-nav="market" class="flex flex-col items-center justify-center w-full py-1 text-primary-600 hover:text-primary-700 transition group">
    <svg class="w-5 h-5 mb-0.5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg>
    <span class="text-[10px] font-black uppercase tracking-tight">Market</span>
  </a>

  <a href="/agriculture/mandi-bhav.html" data-bottom-nav="mandi" class="flex flex-col items-center justify-center w-full py-1 text-green-600 hover:text-green-700 transition group">
    <svg class="w-5 h-5 mb-0.5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
    <span class="text-[10px] font-bold tracking-tight">Mandi</span>
  </a>

  <button id="bottom-nav-menu-btn" data-bottom-nav="menu" class="flex flex-col items-center justify-center w-full py-1 text-slate-500 hover:text-primary-600 transition group">
    <svg class="w-5 h-5 mb-0.5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 6h16M4 12h16m-7 6h7"/></svg>
    <span class="text-[10px] font-bold tracking-tight">Menu</span>
  </button>
</nav>
`;


/*
 * Section bottom bars: on the AI prompt, mehndi and wedding pages the bar shows
 * that section's own places, plus one Home button. Items: [key, href, icon, label, extra attributes].
 * main.js highlights the item whose `key` matches the current address.
 */
const SECTION_NAVS = [
  {
    match: (path) => path.startsWith('/aiprompt/'),
    color: 'text-[#3A0CA3]',
    items: [
      ['prompts', '/aiprompt/', '✨', 'Prompts', 'data-category=""'],
      ['trending', '/aiprompt/?sort=trending', '🔥', 'Trending', 'data-see-all="trending"'],
      ['latest', '/aiprompt/?sort=latest', '🆕', 'Latest', 'data-see-all="latest"'],
      ['app', 'https://play.google.com/store/apps/details?id=com.trendingaiprompt.app', '📱', 'Get App', 'target="_blank" rel="noopener"'],
    ],
  },
  {
    match: (path) => path.startsWith('/mehndi/') || path.startsWith('/directory/mehndi-artist'),
    color: 'text-[#651F2B]',
    items: [
      ['designs', '/mehndi/design/', '🖐️', 'Designs'],
      ['artist', '/directory/mehndi-artist-in-paraspur.html', '📅', 'Book Artist'],
      ['dulhan', '/directory/dulhan-bridal-package-paraspur.html', '👰', 'Dulhan'],
      ['learn', '/mehndi/', '▶️', 'Tutorials'],
    ],
  },
  {
    match: (path) => /^\/directory\/(bridal-makeup|dulhan-bridal|wedding-photographers|best-beauty-parlour|pbc-makeup|wedding-shopping)/.test(path),
    color: 'text-pink-700',
    items: [
      ['makeup', '/directory/bridal-makeup-in-paraspur.html', '💄', 'Makeup'],
      ['mehndi', '/directory/mehndi-artist-in-paraspur.html', '🖐️', 'Mehndi'],
      ['photo', '/directory/wedding-photographers-paraspur.html', '📸', 'Photo'],
      ['dulhan', '/directory/dulhan-bridal-package-paraspur.html', '👰', 'Book'],
    ],
  },
];

const HOME_ITEM = `
  <a href="/" data-bottom-nav="home" class="flex flex-col items-center justify-center w-full py-1 text-slate-500 hover:text-primary-600 transition">
    <svg class="w-5 h-5 mb-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
    <span class="text-[10px] font-bold tracking-tight">Home</span>
  </a>`;

/** The bottom bar for a page path (without the site's base path). */
export function mobileBottomNav(path) {
  const section = SECTION_NAVS.find((s) => s.match(path));
  if (!section) return DEFAULT_BOTTOM_NAV;
  const items = section.items
    .map(([key, href, icon, label, attrs = '']) => `
  <a href="${href}" ${attrs} data-bottom-nav="${key}" data-active-color="${section.color}" class="flex flex-col items-center justify-center w-full py-1 text-slate-500 transition">
    <span class="text-[19px] leading-5 mb-0.5" aria-hidden="true">${icon}</span>
    <span class="text-[10px] font-bold tracking-tight whitespace-nowrap">${label}</span>
  </a>`)
    .join('');
  return `
<nav id="mobile-bottom-nav" aria-label="Section" class="fixed bottom-0 left-0 right-0 z-[9999] bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-2xl md:hidden px-1 py-1 flex items-center justify-around pointer-events-auto touch-manipulation">${HOME_ITEM}${items}
</nav>
`;
}

export const MobileBottomNav = DEFAULT_BOTTOM_NAV;

// Empty placeholder banner removed to prevent Google AdSense "Placeholder ads / ad intent without content" policy flag
export const AdBanner = ``;

export const Footer = `
<footer class="bg-slate-900 text-slate-300 py-16">
  <div class="container mx-auto px-4">
    <div class="grid grid-cols-1 md:grid-cols-4 gap-12">
      <div class="col-span-1 md:col-span-1">
        <a href="/" class="flex flex-col">
          <span class="text-2xl font-display font-black text-white">PARASPUR</span>
          <span class="text-xs font-bold text-slate-500 tracking-widest uppercase">Gonda, Uttar Pradesh</span>
        </a>
        <p class="mt-4 text-sm leading-relaxed text-slate-400">
          The verified community directory and regional information portal for Paraspur block and Gonda district. Connecting citizens with local schools, healthcare, markets, agriculture, and cultural heritage.
        </p>
        <div class="mt-6 text-xs text-slate-400 space-y-1">
          <p>📍 <strong>Block HQ:</strong> Paraspur, Gonda (UP) - 271504</p>
          <p>✉️ <strong>Editorial:</strong> akcatalystsoftware@gmail.com</p>
        </div>
      </div>
      <div>
        <h4 class="text-white font-bold mb-6">Directory & Services</h4>
        <ul class="space-y-3 text-sm">
          <li><a href="/directory/schools.html" class="hover:text-primary-400 transition">Schools & Academies</a></li>
          <li><a href="/directory/hospitals.html" class="hover:text-primary-400 transition">Hospitals & Emergency CHC</a></li>
          <li><a href="/directory/colleges.html" class="hover:text-primary-400 transition">Colleges & Degree Institutes</a></li>
          <li><a href="/directory/banks.html" class="hover:text-primary-400 transition">Banks & IFSC Directory</a></li>
          <li><a href="/directory/libraries.html" class="hover:text-primary-400 transition">Libraries & Study Centers</a></li>
          <li><a href="/paraspur-market.html" class="hover:text-primary-400 transition font-bold text-white">Paraspur Market & Bazaar</a></li>
          <li><a href="/directory/businesses.html" class="hover:text-primary-400 transition">Local Shops & Traders</a></li>
          <li><a href="/villages/index.html" class="hover:text-primary-400 transition">Village & Gram Panchayat Guide</a></li>
        </ul>
      </div>
      <div>
        <h4 class="text-white font-bold mb-6">Regional Knowledge</h4>
        <ul class="space-y-3 text-sm">
          <li><a href="/agriculture/mandi-bhav.html" class="hover:text-green-400 transition font-bold text-green-400">Daily Mandi Rates (Gonda)</a></li>
          <li><a href="/agriculture/index.html" class="hover:text-green-400 transition">Farmer & Agriculture Guide</a></li>
          <li><a href="/directory/temples.html" class="hover:text-amber-400 transition">Sukarkhet Paska & Temples</a></li>
          <li><a href="/blog/tulsidas-ayodhya-paraspur-connection.html" class="hover:text-amber-400 transition">Tulsidas & Paraspur Heritage</a></li>
          <li><a href="/info/pin-code.html" class="hover:text-primary-400 transition">Postal PIN Code (271504)</a></li>
          <li><a href="/info/population.html" class="hover:text-primary-400 transition">Demographics & Census Data</a></li>
          <li><a href="/gonda/index.html" class="hover:text-primary-400 transition">Gonda District Guide</a></li>
          <li><a href="/directory/government-jobs.html" class="hover:text-primary-400 transition">Sarkari Result & UP Jobs</a></li>
        </ul>
      </div>
      <div>
        <h4 class="text-white font-bold mb-6">Civic & Emergency</h4>
        <div class="space-y-3 text-xs text-slate-300 mb-6">
          <div class="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
            <strong class="text-white block mb-0.5">🚨 Emergency Helplines</strong>
            <p class="text-slate-400">Ambulance: <a href="tel:108" class="text-red-400 font-bold hover:underline">108</a> / <a href="tel:102" class="text-red-400 font-bold hover:underline">102</a></p>
            <p class="text-slate-400">Police Assistance: <a href="tel:112" class="text-amber-400 font-bold hover:underline">112</a></p>
            <p class="text-slate-400">Women Helpline: <a href="tel:1090" class="text-primary-400 font-bold hover:underline">1090</a></p>
          </div>
          <div class="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
            <strong class="text-white block mb-0.5">🏛️ Administrative Unit</strong>
            <p class="text-slate-400">Block: Paraspur | Tehsil: Colonelganj</p>
            <p class="text-slate-400">District: Gonda | State: Uttar Pradesh</p>
          </div>
        </div>
        <a href="/contact.html" class="inline-block w-full py-2.5 px-4 bg-primary-600 hover:bg-primary-500 text-white font-bold text-center text-xs uppercase tracking-wider rounded-xl transition">
          Submit Directory Listing →
        </a>
      </div>
    </div>
    <div class="mt-16 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center text-xs text-slate-400">
      <p>&copy; 2026 Paraspur.com. All rights reserved. Independent regional directory for Paraspur Block, Gonda (UP).</p>
      <div class="flex flex-wrap gap-4 mt-4 md:mt-0 justify-center">
        <a href="/about-website.html" class="hover:text-primary-400 transition">About Us</a>
        <a href="/contact.html" class="hover:text-primary-400 transition">Contact</a>
        <a href="/privacy-policy.html" class="hover:text-primary-400 transition">Privacy Policy</a>
        <a href="/terms.html" class="hover:text-primary-400 transition">Terms of Service</a>
        <a href="/disclaimer.html" class="hover:text-primary-400 transition">Disclaimer</a>
        <a href="/sitemap.xml" class="hover:text-primary-400 transition">Sitemap</a>
      </div>
    </div>
  </div>
</footer>
`;
