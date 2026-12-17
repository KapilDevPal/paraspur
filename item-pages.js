/**
 * Build step (used by seo-plugin.js): one indexable page per mehndi design and
 * AI prompt, so each can rank in Google / Google Images, be quoted by AI
 * assistants, and show its own picture when shared on WhatsApp.
 *
 *   /mehndi/design/<title-slug>-<id8>/
 *   /aiprompt/<title-slug>-<id8>/
 *
 * Pages are filled into dist/templates/item.html (built by Vite, so the CSS,
 * header and scripts are the same as every other page).
 */
import { esc, safeUrl } from './src/html.js'
import { mehndiCard, promptCard, countsText, promptDescription, itemPath, MEHNDI_BASE, PROMPT_BASE } from './src/content-cards.js'
import { INCLUDES } from './src/components/apps.js'

const SITE = 'https://paraspur.com'

const TOOL_LINKS = {
  chatgpt: ['ChatGPT', 'https://chatgpt.com/'],
  gemini: ['Gemini', 'https://gemini.google.com/'],
  midjourney: ['Midjourney', 'https://www.midjourney.com/'],
  sora: ['Sora', 'https://sora.chatgpt.com/'],
}

const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim()
const cut = (s, max) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`)
/** "<main> – <suffix>" kept under `max` characters by shortening the main part. */
const fitTitle = (main, suffix, max = 65) => `${cut(clean(main), Math.max(20, max - suffix.length - 3))} – ${suffix}`
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`
const day = (iso) => String(iso || '').slice(0, 10) || undefined

/**
 * All items from a paged API list (50 a page; stops at 2,000 to keep builds quick).
 * `query` adds e.g. "sort=trending", so related prompts and the feeds list the most used first.
 */
/**
 * GET JSON from the content API, retrying network errors and 5xx/429 with backoff.
 * A single blip used to drop every item page from the deploy.
 */
export async function apiFetch(url, tries = 4) {
  let last
  for (let i = 0; i < tries; i++) {
    if (i) await new Promise((r) => setTimeout(r, 2000 * 2 ** i))
    try {
      const res = await fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'paraspur-build/1.0 (+https://paraspur.com)' }, signal: AbortSignal.timeout(30000) })
      if (res.ok) return await res.json()
      last = new Error(`HTTP ${res.status}`)
      if (res.status < 500 && res.status !== 429) break
    } catch (error) {
      last = error
    }
  }
  throw new Error(`${url}: ${last?.cause?.code || last?.message}`)
}

export async function fetchAll(api, path, key, query = '') {
  const items = []
  const seen = new Set()
  for (let page = 1; page <= 40; page++) {
    const data = await apiFetch(`${api}${path}?${query ? `${query}&` : ''}per_page=50&page=${page}`)
    // A score can change while paging: never list an item twice.
    for (const item of data[key] || []) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      items.push(item)
    }
    if (!data.has_more) break
  }
  return items
}

/** Up to 8 others, same category first. */
function related(item, all) {
  const others = all.filter((x) => x.id !== item.id)
  const same = others.filter((x) => x.category?.slug && x.category.slug === item.category?.slug)
  return [...same, ...others.filter((x) => !same.includes(x))].slice(0, 8)
}

/** Views, likes, shares and copies from the API's stats as schema.org counters (only those above 0). */
function interactions(stats) {
  const list = [['ViewAction', stats?.views], ['LikeAction', stats?.likes], ['ShareAction', stats?.shares], ['UseAction', stats?.copies]]
    .filter(([, n]) => Number(n) > 0)
    .map(([type, n]) => ({ '@type': 'InteractionCounter', interactionType: `https://schema.org/${type}`, userInteractionCount: Number(n) }))
  return list.length ? list : undefined
}

function headTags({ title, description, url, image, imageAlt, schema, feed }) {
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${url}">`,
    '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">',
    '<meta property="og:type" content="article">',
    '<meta property="og:site_name" content="Paraspur.com">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${url}">`,
    image && `<meta property="og:image" content="${esc(image)}">`,
    image && `<meta property="og:image:alt" content="${esc(imageAlt)}">`,
    '<meta property="og:locale" content="en_IN">',
    '<meta property="og:locale:alternate" content="hi_IN">',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    image && `<meta name="twitter:image" content="${esc(image)}">`,
    image && `<link rel="preload" as="image" href="${esc(image)}" fetchpriority="high">`,
    feed && `<link rel="alternate" type="application/json" href="${feed[0]}" title="${esc(feed[1])}">`,
    ...schema.map(ld),
  ].filter(Boolean).join('\n  ')
}

const PUBLISHER = { '@type': 'Organization', name: 'Paraspur.com', url: `${SITE}/`, logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png` } }

const crumbsLd = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })),
})

const crumbsNav = (items) => `
    <nav aria-label="Breadcrumb" class="text-xs text-slate-500 mb-5 truncate">
      ${items.map(([name, url], i) => (i < items.length - 1 ? `<a href="${url.replace(SITE, '')}" class="hover:underline">${esc(name)}</a> <span aria-hidden="true">›</span>` : `<span class="text-slate-700">${esc(name)}</span>`)).join(' ')}
    </nav>`

const whatsapp = (text, url) => `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`
const btn = 'inline-flex items-center justify-center gap-2 px-4 min-h-12 text-xs font-bold uppercase tracking-wider rounded-xl transition'
// The main action, big like the app's "Copy prompt" button.
const btnLg = 'inline-flex items-center justify-center gap-2 px-6 h-[52px] text-base font-bold rounded-xl transition active:opacity-75'

// ---------------------------------------------------------------- mehndi

export function designPage(d, all) {
  const url = SITE + itemPath(MEHNDI_BASE, d, 'mehndi-design')
  const image = safeUrl(d.image_url) || safeUrl(d.thumbnail_url)
  const cat = d.category?.name || 'Mehndi'
  const desc = clean(d.description)
  const extra = desc && desc.toLowerCase() !== clean(d.title).toLowerCase() ? desc : ''
  const title = fitTitle(d.title, 'Mehndi Design')
  const description = cut(`${extra || clean(d.title)}. Free ${cat.toLowerCase()} design – see the full photo and share it with your mehndi artist on WhatsApp. मेहंदी डिज़ाइन फोटो।`, 165)
  const trail = [['Home', `${SITE}/`], ['Mehndi', `${SITE}/mehndi/`], ['Designs', `${SITE}${MEHNDI_BASE}`], [clean(d.title), url]]
  const more = related(d, all)

  const schema = [
    {
      '@context': 'https://schema.org', '@type': 'ImageObject',
      name: clean(d.title), description: extra || `${clean(d.title)} – ${cat} mehndi design`,
      contentUrl: image, thumbnailUrl: safeUrl(d.thumbnail_url) || image, url,
      uploadDate: day(d.created_at), keywords: [cat, ...(d.tags || []), 'mehndi design', 'मेहंदी डिज़ाइन'].join(', '),
      inLanguage: 'en-IN', isPartOf: { '@type': 'CollectionPage', name: 'Mehndi Design Gallery', url: `${SITE}${MEHNDI_BASE}` },
      creditText: 'Paraspur.com', copyrightNotice: 'Paraspur.com', publisher: PUBLISHER, isAccessibleForFree: true,
      mainEntityOfPage: url, representativeOfPage: true,
    },
    crumbsLd(trail),
  ]

  const main = `
  <div class="container mx-auto px-4 max-w-6xl" style="--accent:#651F2B;--accent-soft:#F7E9EB">${crumbsNav(trail)}
    <article class="grid md:grid-cols-2 gap-5 md:gap-8 items-start">
      <figure class="-mx-4 md:mx-0 bg-white md:rounded-3xl md:border border-slate-200 overflow-hidden">
        ${image ? `<img src="${esc(image)}" alt="${esc(d.title)} – ${esc(cat)} mehndi design" fetchpriority="high" class="w-full h-auto max-h-[80vh] object-contain bg-slate-100">` : ''}
      </figure>
      <div>
        <p class="text-xs font-bold uppercase tracking-wider text-[#9C7A3C]">${esc(cat)}${d.featured ? ' · ★ Featured' : ''}</p>
        <h1 class="text-3xl md:text-4xl font-display font-black text-slate-900 mt-1">${esc(d.title)}</h1>
        <p class="text-lg text-[#651F2B] font-semibold mt-2" lang="hi">मेहंदी डिज़ाइन – बड़ी फोटो देखें और शेयर करें</p>
        ${extra ? `<p class="text-slate-600 mt-4">${esc(extra)}</p>` : ''}
        ${d.tags?.length ? `<div class="flex flex-wrap gap-2 mt-4">${d.tags.map((t) => `<span class="px-3 py-1 bg-slate-100 text-slate-600 text-xs font-semibold rounded-full">#${esc(t)}</span>`).join('')}</div>` : ''}
        <div class="grid grid-cols-2 md:flex md:flex-wrap gap-3 mt-6">
          <a href="${whatsapp(`${clean(d.title)} – mehndi design:`, url)}" target="_blank" rel="noopener" class="${btnLg} col-span-2 bg-[#25D366] text-white hover:bg-[#1da851]">Send on WhatsApp</a>
          <button type="button" data-share class="${btn} bg-[#651F2B] text-white hover:bg-[#4A1620]">Share / copy link</button>
          ${image ? `<a href="${esc(image)}" target="_blank" rel="noopener" class="${btn} bg-white border border-slate-200 hover:border-[#651F2B]">Full image</a>` : ''}
        </div>
        <div class="mt-8 bg-white rounded-2xl border border-slate-200 p-5 text-sm text-slate-600 space-y-2">
          <h2 class="text-base font-bold text-slate-900">Using this design</h2>
          <p>Show the full photo to your mehndi artist, or send them this page on WhatsApp. For a darker colour, apply on clean, dry skin, leave the paste on for 6–8 hours and keep water away for 12 hours.</p>
          <p lang="hi">यह फोटो अपनी मेहंदी वाली को दिखाएँ या WhatsApp पर भेजें। गहरे रंग के लिए मेहंदी 6–8 घंटे लगी रहने दें और 12 घंटे तक पानी से बचाएँ।</p>
          <p>Want this design for your wedding? <a href="/directory/mehndi-artist-in-paraspur.html#book" class="text-[#651F2B] font-semibold underline">Book a mehndi artist in Paraspur &amp; Gonda</a> <span lang="hi">(मेहंदी आर्टिस्ट बुक करें)</span>, or see the <a href="/directory/dulhan-bridal-package-paraspur.html" class="text-[#651F2B] font-semibold underline">dulhan package</a> and <a href="/directory/bridal-makeup-in-paraspur.html" class="text-[#651F2B] font-semibold underline">bridal makeup</a>.</p>
        </div>
      </div>
    </article>
    ${more.length ? `
    <section class="mt-14" aria-labelledby="more-title">
      <div class="flex items-end justify-between gap-4 mb-5">
        <h2 id="more-title" class="text-2xl font-display font-black text-slate-900">More ${esc(cat.toLowerCase())} designs</h2>
        <a href="${MEHNDI_BASE}" class="shrink-0 text-sm font-bold text-[#651F2B] hover:underline">All designs →</a>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">${more.map((x) => mehndiCard(x)).join('')}</div>
    </section>` : ''}
    <a href="/aiprompt/" class="mt-12 flex items-center gap-4 bg-white rounded-2xl border border-slate-200 p-5 hover:border-[#3A0CA3] transition">
      <span class="w-12 h-12 shrink-0 rounded-xl bg-[#3A0CA3]/10 flex items-center justify-center text-2xl" aria-hidden="true">✨</span>
      <span><span class="block font-bold text-slate-900">AI photo prompts for wedding and festival photos</span><span class="block text-sm text-slate-500" lang="hi">शादी और त्योहार की फोटो के लिए मुफ़्त एआई प्रॉम्प्ट</span></span>
    </a>
  </div>`

  return { path: itemPath(MEHNDI_BASE, d, 'mehndi-design'), url, image, head: headTags({ title, description, url, image, imageAlt: `${d.title} mehndi design`, schema, feed: [`${SITE}${MEHNDI_BASE}designs.json`, 'All mehndi designs (JSON)'] }), main }
}

// ---------------------------------------------------------------- AI prompts

export function promptPage(p, all) {
  const url = SITE + itemPath(PROMPT_BASE, p, 'ai-prompt')
  const image = safeUrl(p.image_url) || safeUrl(p.thumbnail_url)
  const cat = p.category?.name || 'AI Prompt'
  const desc = clean(promptDescription(p))
  const tools = String(p.ai_tool || '').split(/,|\/|\||&|\band\b/i).map((t) => TOOL_LINKS[t.trim().toLowerCase()]).filter(Boolean)
  const toolNames = clean(p.ai_tool) || 'ChatGPT and Gemini'
  const title = fitTitle(p.title, 'AI Photo Prompt')
  const description = cut(`Copy the free ${toolNames} prompt for “${clean(p.title)}”. ${desc || 'Paste it with your photo and get the same look.'}`, 165)
  const trail = [['Home', `${SITE}/`], ['AI Prompts', `${SITE}${PROMPT_BASE}`], [clean(p.title), url]]
  const more = related(p, all)

  const schema = [
    {
      '@context': 'https://schema.org', '@type': 'CreativeWork',
      name: clean(p.title), headline: clean(p.title), description: desc || undefined, text: p.prompt, url,
      image: image || undefined, datePublished: day(p.created_at), inLanguage: 'en',
      genre: cat, keywords: [...(p.tags || []), 'AI photo prompt', toolNames].join(', '),
      isPartOf: { '@type': 'CollectionPage', name: 'Trending AI Photo Prompts', url: `${SITE}${PROMPT_BASE}` },
      publisher: PUBLISHER, isAccessibleForFree: true, mainEntityOfPage: url,
      speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '#prompt-text'] },
      interactionStatistic: interactions(p.stats),
    },
    {
      // Step by step, with the prompt itself, so assistants can walk a user through it.
      '@context': 'https://schema.org', '@type': 'HowTo',
      name: `How to make the “${clean(p.title)}” AI photo`,
      totalTime: 'PT2M', estimatedCost: { '@type': 'MonetaryAmount', currency: 'INR', value: '0' },
      image: image || undefined,
      tool: [{ '@type': 'HowToTool', name: tools.map((t) => t[0]).join(' or ') || toolNames }, { '@type': 'HowToTool', name: 'A clear, front-facing photo' }],
      step: [
        { '@type': 'HowToStep', position: 1, name: 'Copy the prompt', text: p.prompt, url: `${url}#prompt-text` },
        { '@type': 'HowToStep', position: 2, name: `Open ${tools[0]?.[0] || 'ChatGPT or Gemini'} and add your photo`, text: 'Attach a clear, front-facing photo with good light and paste the prompt.' },
        { '@type': 'HowToStep', position: 3, name: 'Adjust and save', text: 'Ask for small changes such as "keep my face the same" or "warmer light", then download the picture.' },
      ],
    },
    crumbsLd(trail),
  ]

  const main = `
  <div class="container mx-auto px-4 max-w-6xl" style="--accent:#3A0CA3;--accent-soft:#F1EDFB">${crumbsNav(trail)}
    <article class="grid md:grid-cols-2 gap-5 md:gap-8 items-start">
      <figure class="-mx-4 md:mx-0 bg-white md:rounded-3xl md:border border-slate-200 overflow-hidden">
        ${image ? `<img src="${esc(image)}" alt="${esc(p.title)} – AI photo example" fetchpriority="high" class="w-full h-auto max-h-[70vh] object-contain bg-slate-100">` : ''}
      </figure>
      <div>
        <p class="text-xs font-bold uppercase tracking-wider text-[#3A0CA3]">${esc(cat)}${p.ai_tool ? ` · Works with ${esc(p.ai_tool)}` : ''}</p>
        <h1 class="text-3xl md:text-4xl font-display font-black text-slate-900 mt-1">${esc(p.title)}</h1>
        ${countsText(p.stats) ? `<p class="text-sm text-[#9C9CA6] mt-1">${esc(countsText(p.stats))}</p>` : ''}
        ${desc ? `<p class="text-slate-600 mt-3">${esc(desc)}</p>` : ''}
        <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 mt-6 mb-2">The prompt</h2>
        <p id="prompt-text" class="p-4 bg-[#EEF0F4] border border-[#E7E8EC] text-[#14151A] text-[15px] leading-[22px] rounded-xl whitespace-pre-wrap select-all">${esc(p.prompt)}</p>
        <div class="grid grid-cols-2 md:flex md:flex-wrap gap-3 mt-4">
          <button type="button" data-copy="#prompt-text" class="${btnLg} col-span-2 bg-[#3A0CA3] text-white hover:bg-[#2B1A6B]">Copy prompt</button>
          ${tools.map(([name, href]) => `<a href="${href}" target="_blank" rel="noopener" class="${btn} bg-white border border-slate-200 hover:border-[#3A0CA3]">Open ${name}</a>`).join('\n          ')}
          <a href="${whatsapp(`${clean(p.title)} – AI photo prompt:`, url)}" target="_blank" rel="noopener" class="${btn} bg-[#25D366] text-white hover:bg-[#1da851]">WhatsApp</a>
          <button type="button" data-share class="${btn} ${tools.length % 2 ? '' : 'col-span-2 '}bg-white border border-slate-200 hover:border-[#3A0CA3]">Share</button>
        </div>
        <div class="mt-8 bg-white rounded-2xl border border-slate-200 p-5 text-sm text-slate-600">
          <h2 class="text-base font-bold text-slate-900 mb-2">How to use it</h2>
          <ol class="list-decimal list-inside space-y-1">
            <li>Tap <strong>Copy prompt</strong>.</li>
            <li>Open ${esc(tools[0]?.[0] || 'ChatGPT or Gemini')}, attach a clear, front-facing photo with good light, and paste the prompt.</li>
            <li>Ask for small changes if needed, such as “keep my face the same” or “warmer light”, then download the picture.</li>
          </ol>
          <p class="mt-3" lang="hi">प्रॉम्प्ट कॉपी करें, ChatGPT या Gemini खोलें, अपनी साफ़ फोटो लगाएँ और प्रॉम्प्ट पेस्ट करें।</p>
          <p class="text-xs text-slate-500 mt-3">Only use photos of yourself, or of people who agree. Results differ between AI apps and versions.</p>
        </div>
      </div>
    </article>
    ${more.length ? `
    <section class="mt-14" aria-labelledby="more-title">
      <div class="flex items-end justify-between gap-4 mb-5">
        <h2 id="more-title" class="text-2xl font-display font-black text-slate-900">More AI photo prompts</h2>
        <a href="${PROMPT_BASE}" class="shrink-0 text-sm font-bold text-[#3A0CA3] hover:underline">All prompts →</a>
      </div>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">${more.map((x) => promptCard(x)).join('')}</div>
    </section>` : ''}
    <div class="mt-12">${INCLUDES['app-trending-ai-prompts']()}</div>
  </div>`

  return { path: itemPath(PROMPT_BASE, p, 'ai-prompt'), url, image, head: headTags({ title, description, url, image, imageAlt: `${p.title} AI photo example`, schema, feed: [`${SITE}${PROMPT_BASE}prompts.json`, 'All AI photo prompts (JSON)'] }), main }
}
