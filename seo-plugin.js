import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs'
import { resolve, join, relative } from 'path'
import { execSync } from 'child_process'
import { Header, Footer } from './src/components/layout.js'
import { INCLUDES } from './src/components/apps.js'
import { mehndiCard, promptCard } from './src/content-cards.js'

const SITE = 'https://paraspur.com'
const CONTENT_API = (process.env.VITE_CONTENT_API || 'https://mandirpedia.com/api/v1').replace(/\/$/, '')

// Galleries whose first page of cards is written into the HTML at build time,
// so Google sees real designs and prompts. The site rebuilds daily (deploy.yml).
const GALLERIES = {
  'mehndi/design/index.html': {
    path: '/mehndi/designs', key: 'designs', card: mehndiCard, url: `${SITE}/mehndi/design/`,
    item: (d) => ({ '@type': 'ImageObject', name: d.title, description: d.description || undefined, contentUrl: d.image_url, thumbnailUrl: d.thumbnail_url }),
  },
  'aiprompt/index.html': {
    path: '/prompt_ai/prompts', key: 'prompts', card: promptCard, url: `${SITE}/aiprompt/`,
    item: (p) => ({ '@type': 'CreativeWork', name: p.title, text: p.prompt, image: p.thumbnail_url, keywords: p.tags?.join(', ') || undefined }),
  },
}

async function fetchFirstPage(path, key) {
  try {
    const res = await fetch(`${CONTENT_API}${path}?per_page=24`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json())[key] || []
  } catch (error) {
    // Never fail the build: the page still loads everything in the browser.
    console.warn(`[seo] could not pre-render ${path}: ${error.message}`)
    return []
  }
}

async function prerenderGallery(html, cfg) {
  const items = await fetchFirstPage(cfg.path, cfg.key)
  if (!items.length) return html
  const cards = items.map((it, i) => cfg.card(it, i < 4)).join('')
  const list = {
    '@context': 'https://schema.org', '@type': 'ItemList', numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: `${cfg.url}?id=${it.id}`, item: cfg.item(it) })),
  }
  return html
    .replace(/(<div id="item-grid"[^>]*)><\/div>/, `$1 data-prerendered="1">${cards}</div>`)
    .replace('</head>', `  <script type="application/ld+json">${JSON.stringify(list).replace(/</g, '\\u003c')}</script>\n</head>`)
}
const DEFAULT_IMAGE = `${SITE}/paraspur-market-banner.jpg`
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
        // Shared sections, e.g. <div data-include="apps-showcase"></div> (see src/components/apps.js)
        html = html.replace(/<div data-include="([a-z0-9-]+)"><\/div>/g, (tag, name) => {
          if (!INCLUDES[name]) throw new Error(`${file}: unknown data-include "${name}"`)
          return INCLUDES[name]()
        })
        if (GALLERIES[file] && !ctx.server) html = await prerenderGallery(html, GALLERIES[file])

        const title = (html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || 'Paraspur, Gonda').trim()
        const desc = (html.match(/<meta\s+name="description"\s+content="([\s\S]*?)"/i)?.[1] || '').replace(/\s+/g, ' ').trim()
        const noindex = isNoindex(html)
        const tags = []
        const has = (re) => re.test(html)

        if (!has(/rel="canonical"/i)) tags.push(`<link rel="canonical" href="${canonicalUrl(file)}" />`)
        if (!noindex && !has(/name="robots"/i))
          tags.push('<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />')
        if (!has(/rel="icon"/i)) tags.push('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />')
        if (!has(/name="theme-color"/i)) tags.push('<meta name="theme-color" content="#0d9488" />')
        if (!has(/property="og:title"/i)) {
          tags.push(
            `<meta property="og:type" content="${file.startsWith('blog/') ? 'article' : 'website'}" />`,
            `<meta property="og:site_name" content="Paraspur.com" />`,
            `<meta property="og:title" content="${esc(title)}" />`,
            `<meta property="og:description" content="${esc(desc)}" />`,
            `<meta property="og:url" content="${pageUrl(file, html)}" />`,
            `<meta property="og:image" content="${DEFAULT_IMAGE}" />`,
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
            `<meta name="twitter:image" content="${DEFAULT_IMAGE}" />`,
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
    closeBundle() {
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
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        files.map((f) => `  <url><loc>${pageUrl(f, html[f])}</loc><lastmod>${lastmodFor(f)}</lastmod><changefreq>${freq(f)}</changefreq><priority>${prio(f)}</priority></url>`).join('\n') + '\n</urlset>\n'
      writeFileSync(resolve(root, 'dist/sitemap.xml'), xml)
    },
  }
}
