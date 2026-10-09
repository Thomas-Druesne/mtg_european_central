// Articles officiels de magic.wizards.com : pas de flux RSS, on lit le sitemap (date de chaque actu)
// puis les balises Open Graph de chaque nouvelle page (titre, image). robots.txt l'autorise.
const SITEMAP = 'https://magic.wizards.com/en/sitemap.xml'
const NEWS = /^https:\/\/magic\.wizards\.com\/en\/news\/([a-z0-9-]+)\/[a-z0-9-]+$/
const DELAY_MS = 300
const headers = { 'User-Agent': 'MTG-European-Central/1.0' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const CATEGORIES = {
  announcements: 'Announcements',
  'mtg-arena': 'MTG Arena',
  'making-magic': 'Making Magic',
  'card-preview': 'Card Preview',
  feature: 'Feature',
  'magic-story': 'Magic Story',
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, '’').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const meta = (html, prop) => html.match(new RegExp(`property="${prop}" content="([^"]*)"`))?.[1]

// `known` : liens déjà en base, pour ne télécharger que les nouvelles pages.
export async function fetchWizards({ maxAgeMs, known = new Set() }) {
  const xml = await (await fetch(SITEMAP, { headers, signal: AbortSignal.timeout(30000) })).text()
  const entries = [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)]
    .map(([, link, date]) => ({ link, date, category: link.match(NEWS)?.[1] }))
    .filter((e) => e.category && Date.now() - new Date(e.date) <= maxAgeMs && !known.has(e.link))

  const articles = []
  for (const e of entries) {
    await sleep(DELAY_MS)
    const res = await fetch(e.link, { headers, signal: AbortSignal.timeout(20000) }).catch(() => null)
    if (!res?.ok) continue
    const html = await res.text()
    const title = meta(html, 'og:title')
    if (!title) continue
    articles.push({
      id: e.link,
      title: decode(title),
      link: e.link,
      source: 'Wizards of the Coast',
      category: CATEGORIES[e.category] || 'News',
      author: 'Wizards of the Coast',
      date: e.date,
      image: meta(html, 'og:image') || null,
    })
  }
  return articles
}
