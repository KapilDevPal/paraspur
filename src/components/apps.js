/**
 * Our Android apps on Google Play. Rendered into the HTML at build time by
 * seo-plugin.js (so crawlers see it), wherever a page has:
 *   <div data-include="apps-showcase"></div>   full section (home page)
 *   <div data-include="apps-strip"></div>      compact box (articles)
 *   <div data-include="app-trending-ai-prompts"></div>   one app (e.g. /aiprompt/)
 *   <div data-include="app-mehndi-designs"></div>        one app (e.g. /mehndi/design/)
 *
 * Icons are copies of the Play Store icons in public/images/apps/.
 * The badge is Google's official "Get it on Google Play" artwork; don't alter it.
 */
const SITE = 'https://paraspur.com';
const play = (id) => `https://play.google.com/store/apps/details?id=${id}`;

export const APPS = [
  {
    key: 'hanuman-chalisa',
    id: 'com.kapildevpal.hanuman_chalisa',
    name: 'Hanuman Chalisa',
    hi: 'हनुमान चालीसा',
    category: 'Devotional',
    schemaCategory: 'LifestyleApplication',
    accent: 'amber',
    desc: 'Read and listen to Hanuman Chalisa in Hindi, with Bajrang Baan, Sankat Mochan Ashtak and Aarti. Works offline.',
    descHi: 'हिंदी में हनुमान चालीसा पढ़ें और सुनें – बजरंग बाण, संकट मोचन अष्टक और आरती के साथ। इंटरनेट के बिना भी चलता है।',
  },
  {
    key: 'mandirpedia',
    id: 'com.mandirpedia',
    name: 'Mandirpedia',
    hi: 'मंदिरपीडिया',
    category: 'Online Puja',
    schemaCategory: 'LifestyleApplication',
    accent: 'rose',
    desc: 'Online puja, Chalisa, Aarti, Bhajan, today’s Panchang and information about Indian temples, in one app.',
    descHi: 'ऑनलाइन पूजा, चालीसा, आरती, भजन, आज का पंचांग और भारत के मंदिरों की जानकारी – एक ही ऐप में।',
    web: { href: 'https://mandirpedia.com/', label: 'mandirpedia.com' },
  },
  {
    key: 'trending-ai-prompts',
    id: 'com.trendingaiprompt.app',
    name: 'Trending AI Photo Edit Prompts',
    hi: 'एआई फोटो एडिट प्रॉम्प्ट',
    category: 'AI Photo Editing',
    schemaCategory: 'DesignApplication',
    accent: 'violet',
    desc: 'Copy the exact prompt behind viral AI photo edits – couple, wedding and festival photos. No sign-up needed.',
    descHi: 'वायरल एआई फोटो का असली प्रॉम्प्ट कॉपी करें – कपल, शादी और त्योहार की फोटो। बिना साइन-अप।',
    web: { href: '/aiprompt/', label: 'Browse prompts on the web' },
  },
  {
    key: 'mehndi-designs',
    id: 'com.mehendi.artofhenna',
    name: 'Mehndi Designs: Henna Art',
    hi: 'मेहंदी डिज़ाइन',
    category: 'Mehndi & Henna',
    schemaCategory: 'LifestyleApplication',
    accent: 'rose',
    desc: 'Bridal, festive and simple mehndi designs for hands and feet, for weddings, Eid and Diwali. Save favourites and show them to your mehndi artist. No ads, no sign-up.',
    descHi: 'शादी, ईद और दिवाली के लिए हाथ और पैर की दुल्हन, त्योहार और आसान मेहंदी डिज़ाइन। पसंद की डिज़ाइन सेव करें और मेहंदी आर्टिस्ट को दिखाएँ। बिना विज्ञापन, बिना साइन-अप।',
    web: { href: '/mehndi/design/', label: 'Browse designs on the web' },
  },
  {
    key: 'indian-space-hub',
    id: 'com.kapildevpal.indiaspacehub',
    name: 'Indian Space Hub',
    hi: 'इंडियन स्पेस हब',
    category: 'ISRO & Space',
    schemaCategory: 'EducationalApplication',
    accent: 'sky',
    desc: 'ISRO launch calendar with live countdowns, mission guides from Chandrayaan to Gaganyaan, and a sky map for stargazing.',
    descHi: 'इसरो लॉन्च कैलेंडर और लाइव काउंटडाउन, चंद्रयान से गगनयान तक मिशन की जानकारी, और तारे देखने के लिए स्काई मैप।',
    web: { href: 'https://indianspacehub.com/', label: 'indianspacehub.com' },
  },
];

// Full class names (Tailwind only keeps classes it can find written out).
const ACCENTS = {
  amber: { chip: 'bg-amber-400/15 text-amber-300', ring: 'hover:border-amber-300/60', light: 'bg-amber-50 text-amber-700' },
  rose: { chip: 'bg-rose-400/15 text-rose-300', ring: 'hover:border-rose-300/60', light: 'bg-rose-50 text-rose-700' },
  violet: { chip: 'bg-violet-400/15 text-violet-300', ring: 'hover:border-violet-300/60', light: 'bg-violet-50 text-violet-700' },
  sky: { chip: 'bg-sky-400/15 text-sky-300', ring: 'hover:border-sky-300/60', light: 'bg-sky-50 text-sky-700' },
};

// The official badge PNG (646×250) has 41px of transparent padding on every side,
// so size it by the visible badge and pull the padding back with negative margins.
const badge = (app, visible = 40) => {
  const h = Math.round((visible * 250) / 168);
  const pad = Math.round((h * 41) / 250);
  return `<a href="${play(app.id)}" target="_blank" rel="noopener" class="inline-block shrink-0" aria-label="Get ${app.name} on Google Play">` +
    `<img src="/images/apps/google-play-badge-en.png" alt="Get it on Google Play" width="646" height="250" loading="lazy" ` +
    `style="height:${h}px;width:auto;margin:-${pad}px" class="block max-w-none"></a>`;
};

const icon = (app, size) =>
  `<img src="/images/apps/${app.key}.webp" alt="${app.name} app icon" width="${size}" height="${size}" loading="lazy" ` +
  `class="shrink-0 rounded-2xl shadow-lg ring-1 ring-black/5" style="width:${size}px;height:${size}px">`;

const external = (href) => /^https?:/.test(href);

/** schema.org data so search engines know these are our apps. */
export function appsJsonLd(apps = APPS) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Paraspur.com Android apps',
    itemListElement: apps.map((a, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'MobileApplication',
        name: a.name,
        alternateName: a.hi,
        operatingSystem: 'ANDROID',
        applicationCategory: a.schemaCategory,
        url: play(a.id),
        image: `${SITE}/images/apps/${a.key}.webp`,
        description: a.desc,
        inLanguage: ['en', 'hi'],
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      },
    })),
  });
}

/** Home page: the full "Official Mobile Apps" section. Compact cards on phones, full cards from md up. */
export function AppsShowcase() {
  const cards = APPS.map((a) => {
    const c = ACCENTS[a.accent];
    const web = a.web
      ? `<a href="${a.web.href}" ${external(a.web.href) ? 'target="_blank" rel="noopener"' : ''} class="text-xs font-semibold text-slate-300 hover:text-white underline underline-offset-4 py-2">${a.web.label}</a>`
      : '';
    return `
          <article class="bg-white/[0.06] backdrop-blur-md rounded-2xl md:rounded-3xl border border-white/10 ${c.ring} p-4 md:p-6 flex flex-col transition-all duration-300 hover:bg-white/[0.09]">
            <div class="flex items-center md:items-start gap-3 md:gap-4">
              <img src="/images/apps/${a.key}.webp" alt="${a.name} app icon" width="72" height="72" loading="lazy" class="shrink-0 w-14 h-14 md:w-[72px] md:h-[72px] rounded-2xl shadow-lg ring-1 ring-black/5">
              <div class="min-w-0">
                <span class="inline-block px-2 py-0.5 ${c.chip} text-[10px] font-black uppercase tracking-widest rounded-full mb-1">${a.category}</span>
                <h3 class="font-display font-black text-base md:text-lg text-white leading-snug">${a.name}</h3>
                <p class="text-xs md:text-sm font-semibold text-slate-300" lang="hi">${a.hi}</p>
              </div>
            </div>
            <p class="text-slate-300 text-[13px] md:text-sm leading-relaxed mt-3 md:mt-4 line-clamp-2 md:line-clamp-none">${a.desc}</p>
            <p class="hidden md:block text-slate-400 text-sm leading-relaxed mt-2" lang="hi">${a.descHi}</p>
            <div class="mt-auto pt-3 md:pt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              ${badge(a, 36)}
              ${web}
            </div>
          </article>`;
  }).join('');

  return `
    <section class="container mx-auto px-3 md:px-4 py-8 md:py-12" aria-labelledby="apps-heading">
      <div class="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 rounded-[2rem] md:rounded-[3rem] p-5 sm:p-8 md:p-14 text-white relative overflow-hidden shadow-2xl">
        <div class="absolute -top-32 -right-24 w-96 h-96 bg-primary-500 rounded-full blur-3xl opacity-20"></div>
        <div class="absolute -bottom-32 -left-24 w-96 h-96 bg-violet-600 rounded-full blur-3xl opacity-20"></div>
        <div class="relative z-10">
          <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3 md:gap-6 mb-5 md:mb-10">
            <div class="max-w-2xl">
              <span class="inline-block px-3 md:px-4 py-1 bg-primary-600 text-white text-[10px] font-black uppercase tracking-widest rounded-full mb-3 md:mb-4">Official Mobile Apps · हमारे ऐप</span>
              <h2 id="apps-heading" class="text-[28px] sm:text-4xl md:text-5xl font-display font-black leading-tight">Get Our Apps on <span class="text-primary-400">Google Play</span></h2>
              <p class="text-sm md:text-base text-slate-300 mt-2 md:mt-4">Free Android apps for daily puja, devotion, AI photo editing, mehndi designs and ISRO space updates.</p>
              <p class="text-sm md:text-base text-slate-400 mt-1" lang="hi">पूजा, भक्ति, एआई फोटो, मेहंदी डिज़ाइन और इसरो की जानकारी के लिए हमारे मुफ़्त ऐप।</p>
            </div>
            <p class="text-[11px] md:text-xs font-bold uppercase tracking-widest text-slate-400">${APPS.length} free apps · No subscription</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-5">${cards}
          </div>
        </div>
      </div>
      <script type="application/ld+json">${appsJsonLd()}</script>
    </section>`;
}

/** Articles: a compact box with every app. */
export function AppsStrip() {
  const rows = APPS.map((a) => `
            <li class="flex items-center gap-3 p-3 bg-white/[0.06] rounded-2xl border border-white/10">
              ${icon(a, 52)}
              <div class="min-w-0 flex-1">
                <p class="text-sm font-bold text-white leading-snug">${a.name}</p>
                <p class="text-xs text-slate-400" lang="hi">${a.hi} · ${a.category}</p>
              </div>
              ${badge(a, 36)}
            </li>`).join('');
  return `
        <aside class="not-prose mt-12 p-6 md:p-8 bg-gradient-to-br from-slate-950 to-slate-800 rounded-[2rem] text-white shadow-xl relative overflow-hidden" aria-label="Our apps on Google Play">
          <div class="absolute -top-16 -right-16 w-48 h-48 bg-primary-500 rounded-full blur-3xl opacity-20"></div>
          <div class="relative z-10">
            <span class="inline-block px-3 py-1 bg-primary-600/30 border border-primary-500/50 text-primary-300 text-[10px] font-black uppercase tracking-widest rounded-full mb-3">Official Android Apps · हमारे ऐप</span>
            <h3 class="font-display font-black text-2xl text-white">Download our free apps</h3>
            <p class="text-slate-400 text-sm mt-1 mb-5" lang="hi">गूगल प्ले स्टोर से हमारे मुफ़्त ऐप डाउनलोड करें।</p>
            <ul class="grid grid-cols-1 md:grid-cols-2 gap-3">${rows}
            </ul>
          </div>
        </aside>`;
}

/** One app, light style (for a related page). */
export function AppCard(key) {
  const a = APPS.find((x) => x.key === key);
  if (!a) return '';
  const c = ACCENTS[a.accent];
  return `
      <section class="rounded-3xl bg-white border border-slate-200 p-5 md:p-8 flex flex-col md:flex-row md:items-center gap-4 md:gap-6" aria-label="${a.name} app">
        ${icon(a, 72)}
        <div class="flex-1 min-w-0">
          <span class="inline-block px-2.5 py-0.5 ${c.light} text-[10px] font-black uppercase tracking-widest rounded-full mb-1.5">Free Android app</span>
          <h2 class="text-2xl font-display font-black text-slate-900">${a.name} <span class="text-base font-bold text-slate-500" lang="hi">· ${a.hi}</span></h2>
          <p class="text-sm text-slate-600 mt-2">${a.desc}</p>
          <p class="text-sm text-slate-500 mt-1" lang="hi">${a.descHi}</p>
        </div>
        ${badge(a, 44)}
        <script type="application/ld+json">${appsJsonLd([a])}</script>
      </section>`;
}

export const INCLUDES = {
  'apps-showcase': AppsShowcase,
  'apps-strip': AppsStrip,
  ...Object.fromEntries(APPS.map((a) => [`app-${a.key}`, () => AppCard(a.key)])),
};
