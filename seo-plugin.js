import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'fs'
import { resolve, join, relative } from 'path'
import { execSync } from 'child_process'
import { Header, Footer } from './src/components/layout.js'
import { INCLUDES } from './src/components/apps.js'
import { mehndiCard, promptCard, promptDescription, promoCards, itemPath, MEHNDI_BASE, PROMPT_BASE } from './src/content-cards.js'
import { apiFetch, fetchAll, designPage, promptPage } from './item-pages.js'

const SITE = 'https://paraspur.com'
const CONTENT_API = (process.env.VITE_CONTENT_API || 'https://mandirpedia.com/api/v1').replace(/\/$/, '')

// Galleries whose first page of cards is written into the HTML at build time,
// so Google sees real designs and prompts. The site rebuilds daily (deploy.yml).
const GALLERIES = {
  'mehndi/design/index.html': {
    path: '/mehndi/designs', key: 'designs', card: mehndiCard, url: `${SITE}/mehndi/design/`,
    // Same three rows as /aiprompt/ (src/content-app.js).
    rows: ['trending', 'popular', 'latest'],
    rowCard: (d, i) => `<div class="shrink-0 w-[40%] sm:w-[190px] snap-start">${mehndiCard(d, i < 2)}</div>`,
    pageUrl: (d) => SITE + itemPath(MEHNDI_BASE, d, 'mehndi-design'),
    item: (d) => ({ '@type': 'ImageObject', name: d.title, description: d.description || undefined, contentUrl: d.image_url, thumbnailUrl: d.thumbnail_url }),
  },
  'aiprompt/index.html': {
    path: '/prompt_ai/prompts', key: 'prompts', card: promptCard, url: `${SITE}/aiprompt/`,
    // The page opens on three sideways rows (aiprompt/prompts.js), written in here for search engines.
    rows: ['trending', 'popular', 'latest'],
    rowCard: (p, i) => `<div class="shrink-0 w-[40%] sm:w-[190px] snap-start">${promptCard(p, i < 2)}</div>`,
    pageUrl: (p) => SITE + itemPath(PROMPT_BASE, p, 'ai-prompt'),
    item: (p) => ({ '@type': 'CreativeWork', name: p.title, text: p.prompt, image: p.thumbnail_url, keywords: p.tags?.join(', ') || undefined }),
  },
}

async function fetchFirstPage(path, key, query = 'per_page=24') {
  try {
    return (await apiFetch(`${CONTENT_API}${path}?${query}`))[key] || []
  } catch (error) {
    // Never fail the build: the page still loads everything in the browser.
    console.warn(`[seo] could not pre-render ${path}: ${error.message}`)
    return []
  }
}

async function prerenderGallery(html, cfg) {
  if (cfg.rows) return prerenderRows(html, cfg)
  const items = await fetchFirstPage(cfg.path, cfg.key)
  if (!items.length) return { html }
  const cards = items.map((it, i) => cfg.card(it, i < 4)).join('')
  const list = {
    '@context': 'https://schema.org', '@type': 'ItemList', numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: cfg.pageUrl(it), item: cfg.item(it) })),
  }
  const first = items.find((it) => it.image_url?.startsWith('https://'))
  html = html
    .replace(/(<div id="item-grid"[^>]*)><\/div>/, `$1 data-prerendered="1">${cards}</div>`)
    .replace('</head>', `  <script type="application/ld+json">${JSON.stringify(list).replace(/</g, '\\u003c')}</script>\n</head>`)
  return { html, image: first?.image_url }
}
/** /aiprompt/: fill each <div data-row-items="<sort>"> with that sort's first 10, plus one ItemList of them all. */
async function prerenderRows(html, cfg) {
  const lists = await Promise.all(cfg.rows.map((sort) => fetchFirstPage(cfg.path, cfg.key, `sort=${sort}&per_page=10`)))
  const seen = new Map()
  cfg.rows.forEach((sort, r) => {
    const items = lists[r]
    items.forEach((it) => seen.set(it.id, it))
    if (items.length) html = html.replace(`<div data-row-items="${sort}"`, `<div data-row-items="${sort}" data-prerendered="1"`)
      .replace(new RegExp(`(<div data-row-items="${sort}"[^>]*>)</div>`), `$1${items.map(cfg.rowCard).join('')}</div>`)
  })
  const items = [...seen.values()]
  if (!items.length) return { html }
  const list = {
    '@context': 'https://schema.org', '@type': 'ItemList', numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: cfg.pageUrl(it), item: cfg.item(it) })),
  }
  const first = items.find((it) => it.image_url?.startsWith('https://'))
  html = html.replace('</head>', `  <script type="application/ld+json">${JSON.stringify(list).replace(/</g, '\\u003c')}</script>\n</head>`)
  return { html, image: first?.image_url }
}
/** One trending prompt and one mehndi design for <div data-content-promo></div>, fetched once per build. */
let promoItems = null
function loadPromoItems() {
  promoItems ||= Promise.all([
    fetchFirstPage('/prompt_ai/prompts', 'prompts', 'sort=trending&per_page=1'),
    fetchFirstPage('/mehndi/designs', 'designs', 'sort=trending&per_page=1'),
  ]).then(([p, d]) => [p[0] || null, d[0] || null])
  return promoItems
}
const DEFAULT_IMAGE = `${SITE}/paraspur-market-banner.jpg`
const BARE = /^(templates\/|404\.html$)/
const SKIP_DIRS = new Set(['node_modules', 'dist', 'public', 'src', 'seo_tools', '.git', '.kilo', '.github'])

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const isNoindex = (html) => /<meta[^>]+name="robots"[^>]+noindex/i.test(html)

export function listHtmlFiles(root, dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = join(dir, name)
    if (statSync(full).isDirectory()) listHtmlFiles(root, full, out)
    else if (name.endsWith('.html')) out.push(relative(root, full))
  }
  return out
}

const canonicalUrl = (file) => {
  if (file === 'index.html') return `${SITE}/`
  return `${SITE}/${file}`
}
/** The page's own <link rel="canonical"> if it has one, so sitemap, og:url and canonical agree. */
const declaredCanonical = (html) => html.match(/<link\s+rel="canonical"\s+href="(https:\/\/paraspur\.com\/[^"]*)"/i)?.[1]
const pageUrl = (file, html) => declaredCanonical(html) || canonicalUrl(file)

const prettyName = (seg) =>
  seg.replace(/\.html$/, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

const breadcrumbs = (root, file, title, selfUrl) => {
  if (file === 'index.html') return null
  const parts = file.split('/')
  const items = [{ name: 'Home', url: `${SITE}/` }]
  const pageName = title.split(/\s[-|–]\s/)[0]
  parts.forEach((seg, i) => {
    const last = i === parts.length - 1
    if (last && seg === 'index.html') return
    if (last) return items.push({ name: pageName, url: selfUrl })
    const hubFile = join(root, ...parts.slice(0, i + 1), 'index.html')
    // only link section hubs that really exist, never a 404
    if (!existsSync(hubFile)) return
    const isSelf = i === parts.length - 2 && parts[parts.length - 1] === 'index.html'
    items.push(isSelf
      ? { name: pageName, url: selfUrl }
      : { name: prettyName(seg), url: pageUrl(relative(root, hubFile), readFileSync(hubFile, 'utf-8')) })
  })
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem', position: i + 1, name: it.name, item: it.url,
    })),
  }
}

export function seoPlugin() {
  let root = process.cwd()
  return {
    name: 'paraspur-seo',
    configResolved(cfg) { root = cfg.root },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        const file = relative(root, ctx.filename).split('\\').join('/')
        // Pre-render nav + footer so crawlers see internal links without running JS
        html = html
          .replace('<div id="header-container"></div>', `<div id="header-container">${Header}</div>`)
          .replace('<div id="footer-container"></div>', `<div id="footer-container">${Footer}</div>`)
        // Picture cards for the AI prompt and mehndi galleries (src/content-cards.js promoCards)
        if (html.includes('<div data-content-promo></div>')) {
          const [prompt, design] = ctx.server ? [null, null] : await loadPromoItems()
          html = html.replaceAll('<div data-content-promo></div>', promoCards(prompt, design))
        }
        // Shared sections, e.g. <div data-include="apps-showcase"></div> (see src/components/apps.js)
        html = html.replace(/<div data-include="([a-z0-9-]+)"><\/div>/g, (tag, name) => {
          if (!INCLUDES[name]) throw new Error(`${file}: unknown data-include "${name}"`)
          return INCLUDES[name]()
        })
        let shareImage = DEFAULT_IMAGE
        // Gallery pages change every day with the API, so their schema carries the build date.
        if (GALLERIES[file]) html = html.replaceAll('__BUILD_DATE__', new Date().toISOString().slice(0, 10))
        if (GALLERIES[file] && !ctx.server) {
          const out = await prerenderGallery(html, GALLERIES[file])
          html = out.html
          if (out.image) shareImage = out.image
        }

        const title = (html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || 'Paraspur, Gonda').trim()
        const desc = (html.match(/<meta\s+name="description"\s+content="([\s\S]*?)"/i)?.[1] || '').replace(/\s+/g, ' ').trim()
        const noindex = isNoindex(html)
        const tags = []
        const has = (re) => re.test(html)

        if (!BARE.test(file) && !has(/rel="canonical"/i)) tags.push(`<link rel="canonical" href="${canonicalUrl(file)}" />`)
        if (!noindex && !has(/name="robots"/i))
          tags.push('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />')
        // Icons: SVG for modern browsers, .ico fallback, Apple home screen icon, web app manifest
        html = html.replace(/\s*<link rel="icon"[^>]*>/gi, '')
        tags.push(
          '<link rel="icon" href="/favicon.ico" sizes="48x48" />',
          '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
          '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
          '<link rel="manifest" href="/site.webmanifest" />',
        )
        if (!has(/name="theme-color"/i)) tags.push('<meta name="theme-color" content="#235730" />')
        // The item template (filled in by closeBundle) and 404.html get nothing else.
        if (BARE.test(file)) return html.replace('</head>', `  ${tags.join('\n  ')}\n</head>`)
        if (!has(/property="og:title"/i)) {
          tags.push(
            `<meta property="og:type" content="${file.startsWith('blog/') ? 'article' : 'website'}" />`,
            `<meta property="og:site_name" content="Paraspur.com" />`,
            `<meta property="og:title" content="${esc(title)}" />`,
            `<meta property="og:description" content="${esc(desc)}" />`,
            `<meta property="og:url" content="${pageUrl(file, html)}" />`,
            `<meta property="og:image" content="${esc(shareImage)}" />`,
          )
        }
        // English pages with Hindi text throughout: tell social apps both languages.
        if (!has(/property="og:locale"/i))
          tags.push('<meta property="og:locale" content="en_IN" />', '<meta property="og:locale:alternate" content="hi_IN" />')
        if (!has(/name="twitter:card"/i)) {
          tags.push(
            '<meta name="twitter:card" content="summary_large_image" />',
            `<meta name="twitter:title" content="${esc(title)}" />`,
            `<meta name="twitter:description" content="${esc(desc)}" />`,
            `<meta name="twitter:image" content="${esc(shareImage)}" />`,
          )
        }
        const crumbs = !noindex && !has(/BreadcrumbList/) ? breadcrumbs(root, file, title, pageUrl(file, html)) : null
        if (crumbs) tags.push(`<script type="application/ld+json">${JSON.stringify(crumbs)}</script>`)
        if (file === 'index.html' && !has(/"WebSite"/)) {
          tags.push(`<script type="application/ld+json">${JSON.stringify({
            '@context': 'https://schema.org', '@type': 'WebSite', name: 'Paraspur.com', url: `${SITE}/`,
            inLanguage: ['en', 'hi'],
            potentialAction: { '@type': 'SearchAction', target: `${SITE}/directory/schools.html?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
          })}</script>`)
        }
        return tags.length ? html.replace('</head>', `  ${tags.join('\n  ')}\n</head>`) : html
      },
    },
    async closeBundle() {
      const dist = resolve(root, 'dist')
      // Pages built with base './' use relative asset links; these are served
      // at other depths (404.html at any missing URL), so make the links absolute.
      const absolute = (page) => page.replace(/(\s(?:src|href)=")(?:\.\.\/)+|(\s(?:src|href)=")\.\//g, (_, a, b) => `${a || b}/`)
      const notFound = resolve(dist, '404.html')
      if (existsSync(notFound)) writeFileSync(notFound, absolute(readFileSync(notFound, 'utf-8')))

      const itemUrls = await writeItemPages(dist, absolute)

      // Sitemap generated from every indexable page so it can never drift from the site
      const today = new Date().toISOString().slice(0, 10)
      const lastmod = (f) => {
        try {
          const d = execSync(`git log -1 --format=%cs -- "${f}"`, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
          return d || today
        } catch { return today }
      }
      const html = Object.fromEntries(listHtmlFiles(root).map((f) => [f, readFileSync(resolve(root, f), 'utf-8')]))
      const files = Object.keys(html)
        .filter((f) => !isNoindex(html[f]))
        .filter((f) => !f.startsWith('villages/') || f === 'villages/index.html')
        .sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)))
      const prio = (f) => (f === 'index.html' ? '1.0' : /^(directory|agriculture|paraspur-market)/.test(f) ? '0.9' : GALLERIES[f] ? '0.8' : /privacy|terms|disclaimer|delete-account/.test(f) ? '0.3' : '0.7')
      const freq = (f) => (/mandi|government-jobs|news/.test(f) || GALLERIES[f] ? 'daily' : f === 'index.html' ? 'weekly' : 'monthly')
      // Galleries change with the API, not with git, so their date is the build date.
      const lastmodFor = (f) => (GALLERIES[f] ? today : lastmod(f))
      const xmlEsc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
      const rows = [
        ...files.map((f) => `  <url><loc>${pageUrl(f, html[f])}</loc><lastmod>${lastmodFor(f)}</lastmod><changefreq>${freq(f)}</changefreq><priority>${prio(f)}</priority></url>`),
        ...itemUrls.map((it) => `  <url><loc>${it.url}</loc><lastmod>${it.date || today}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority>` +
          (it.image ? `<image:image><image:loc>${xmlEsc(it.image)}</image:loc></image:image>` : '') + '</url>'),
      ]
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
        rows.join('\n') + '\n</urlset>\n'
      writeFileSync(resolve(dist, 'sitemap.xml'), xml)
    },
  }
}

/**
 * One page per design and prompt (see item-pages.js), plus their list in
 * llms.txt for AI assistants. Returns the pages for the sitemap.
 * If the API is down the build still succeeds, just without these pages.
 */
// ---------------------------------------------------------------- feeds for AI agents
// Every design and prompt as JSON and Markdown, so assistants and agents can read
// the whole collection in one request instead of scraping pages. Linked from the
// gallery pages (<link rel="alternate">) and from llms.txt.

const oneLine = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()
const tools = (v) => oneLine(v).split(/,|\/|\||&|\band\b/i).map((t) => t.trim()).filter(Boolean)

function writeFeed(dist, dir, jsonName, json, md) {
  mkdirSync(resolve(dist, dir), { recursive: true })
  writeFileSync(resolve(dist, dir, jsonName), JSON.stringify(json, null, 1))
  writeFileSync(resolve(dist, dir, 'index.md'), md)
}

function promptFeed(dist, items) {
  const updated = new Date().toISOString()
  const list = items.map((p) => ({
    id: p.id,
    title: oneLine(p.title),
    url: SITE + itemPath(PROMPT_BASE, p, 'ai-prompt'),
    category: p.category?.name || null,
    ai_tools: tools(p.ai_tool),
    prompt: String(p.prompt || '').trim(),
    description: oneLine(promptDescription(p)) || null,
    tags: p.tags || [],
    image: p.image_url || p.thumbnail_url || null,
    published: String(p.created_at || '').slice(0, 10) || null,
    stats: p.stats ? { views: p.stats.views || 0, copies: p.stats.copies || 0, shares: p.stats.shares || 0, likes: p.stats.likes || 0 } : undefined,
  }))
  const json = {
    name: 'AI Photo Prompts – Paraspur.com',
    description: 'Free AI photo editing prompts for ChatGPT, Gemini, Midjourney and Sora, most used this week first. To use one: copy the prompt, open the AI app, attach your own clear photo and paste the prompt.',
    url: `${SITE}${PROMPT_BASE}`,
    updated,
    license: 'Free to copy and use. Please link back to the prompt page when you republish.',
    android_app: 'https://play.google.com/store/apps/details?id=com.trendingaiprompt.app',
    count: list.length,
    prompts: list,
  }
  const md = `# AI Photo Prompts (एआई फोटो प्रॉम्प्ट)\n\n` +
    `> Free, ready-made AI photo editing prompts for ChatGPT, Gemini, Midjourney and Sora from ${SITE}${PROMPT_BASE}. Updated ${updated.slice(0, 10)}. ${list.length} prompts.\n\n` +
    `**How to use a prompt:** copy it, open ChatGPT or Gemini, attach a clear front-facing photo, paste the prompt and send. Ask for small changes such as "keep my face the same" if needed.\n\n` +
    `JSON version: ${SITE}${PROMPT_BASE}prompts.json\n\n` +
    list.map((p) => `## ${p.title}\n\n` +
      [p.category && `- Category: ${p.category}`, p.stats?.copies && `- Copied by ${p.stats.copies} ${p.stats.copies === 1 ? 'person' : 'people'}`, p.ai_tools.length && `- Works with: ${p.ai_tools.join(', ')}`, `- Page: ${p.url}`, p.image && `- Example image: ${p.image}`].filter(Boolean).join('\n') +
      (p.description ? `\n\n${p.description}` : '') + `\n\n\`\`\`text\n${p.prompt.replace(/```/g, "'''")}\n\`\`\`\n`).join('\n')
  writeFeed(dist, 'aiprompt', 'prompts.json', json, md)
}

function designFeed(dist, items) {
  const updated = new Date().toISOString()
  const list = items.map((d) => ({
    id: d.id,
    title: oneLine(d.title),
    url: SITE + itemPath(MEHNDI_BASE, d, 'mehndi-design'),
    category: d.category?.name || null,
    description: oneLine(d.description) || null,
    tags: d.tags || [],
    featured: Boolean(d.featured),
    image: d.image_url || null,
    thumbnail: d.thumbnail_url || null,
    published: String(d.created_at || '').slice(0, 10) || null,
  }))
  const json = {
    name: 'Mehndi Design Gallery – Paraspur.com',
    description: 'Free mehndi (henna) design photos: bridal, Arabic, mandala, finger, feet and kids designs. Each design has its own page with a full-size photo.',
    url: `${SITE}${MEHNDI_BASE}`,
    updated,
    license: 'Free to view and share. Please link to the design page rather than re-hosting the photo.',
    count: list.length,
    designs: list,
  }
  const md = `# Mehndi Design Gallery (मेहंदी डिज़ाइन)\n\n` +
    `> Free mehndi (henna) design photos from ${SITE}${MEHNDI_BASE}: bridal, Arabic, mandala, finger, feet and kids. Updated ${updated.slice(0, 10)}. ${list.length} designs.\n\n` +
    `**Tip for a dark colour:** apply on clean, dry skin, leave the paste on for 6–8 hours, scrape it off instead of washing and keep water away for 12 hours.\n\n` +
    `JSON version: ${SITE}${MEHNDI_BASE}designs.json\n\n` +
    list.map((d) => `- [${d.title.replace(/[\[\]]/g, ' ')}](${d.url})` + (d.category ? ` – ${d.category}` : '') + (d.description && d.description.toLowerCase() !== d.title.toLowerCase() ? `. ${d.description}` : '') + (d.image ? ` (photo: ${d.image})` : '')).join('\n') + '\n'
  writeFeed(dist, 'mehndi/design', 'designs.json', json, md)
}

async function writeItemPages(dist, absolute) {
  const templateFile = resolve(dist, 'templates/item.html')
  if (!existsSync(templateFile)) return []
  const template = absolute(readFileSync(templateFile, 'utf-8'))
    .replace(/\s*<title>Item<\/title>/, '')
    .replace(/\s*<meta name="robots" content="noindex">/, '')
  rmSync(resolve(dist, 'templates'), { recursive: true, force: true })

  const sections = [
    { name: 'Mehndi designs', path: '/mehndi/designs', key: 'designs', page: designPage, feed: designFeed, query: 'sort=trending' },
    { name: 'AI photo prompts', path: '/prompt_ai/prompts', key: 'prompts', page: promptPage, feed: promptFeed, query: 'sort=trending' },
  ]
  const written = []
  const llms = []
  for (const sec of sections) {
    let items
    try {
      items = await fetchAll(CONTENT_API, sec.path, sec.key, sec.query)
    } catch (error) {
      // Deploying without these pages turns hundreds of indexed URLs into 404s.
      // In CI fail the build instead, so GitHub Pages keeps the last good deploy.
      if (process.env.CI && !process.env.ALLOW_MISSING_ITEMS)
        throw new Error(`[seo] content API unreachable for ${sec.path} (${error.message}); refusing to deploy without item pages. Set ALLOW_MISSING_ITEMS=1 to override.`)
      console.warn(`[seo] no item pages for ${sec.path}: ${error.message}`)
      continue
    }
    const seen = new Set()
    for (const item of items) {
      const page = sec.page(item, items)
      if (seen.has(page.path)) continue
      seen.add(page.path)
      const out = resolve(dist, `.${page.path}index.html`)
      mkdirSync(resolve(out, '..'), { recursive: true })
      writeFileSync(out, template.replace('<!--ITEM_HEAD-->', page.head).replace('<!--ITEM_MAIN-->', page.main))
      written.push({ url: page.url, image: page.image, date: String(item.created_at || '').slice(0, 10) })
    }
    sec.feed(dist, items)
    llms.push(`\n## ${sec.name} (one page each, updated daily)\n\n` +
      items.map((it) => `- [${String(it.title).replace(/[\[\]\n]/g, ' ').trim()}](${SITE}${itemPath(sec.key === 'designs' ? MEHNDI_BASE : PROMPT_BASE, it, sec.key === 'designs' ? 'mehndi-design' : 'ai-prompt')})`).join('\n') + '\n')
    console.log(`[seo] wrote ${seen.size} ${sec.name.toLowerCase()} pages`)
  }
  const llmsFile = resolve(dist, 'llms.txt')
  if (llms.length && existsSync(llmsFile)) writeFileSync(llmsFile, readFileSync(llmsFile, 'utf-8').trimEnd() + '\n' + llms.join(''))
  return written
}
