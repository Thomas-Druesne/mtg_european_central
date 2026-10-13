import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Annonces Banned & Restricted officielles de Wizards sur 1 an : liste tirée du sitemap,
// puis chaque annonce est lue (titre, résumé, cartes touchées par format). robots.txt l'autorise.
const SITEMAP = 'https://magic.wizards.com/en/sitemap.xml'
const OUTPUT = fileURLToPath(new URL('../public/data/bans.json', import.meta.url))
const KEEP_MS = 365 * 24 * 60 * 60 * 1000
const headers = { 'User-Agent': 'MTG-European-Central/1.0' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
// Version du lecteur d'annonces : une annonce lue avec une version plus ancienne est relue.
const PARSER = 3
const STATUS = [
  [/is now only banned as a commander/i, 'commanderOnly'],
  [/is banned as a commander/i, 'commanderBanned'],
  [/is no longer banned|is unbanned/i, 'unbanned'],
  [/is no longer restricted|is unrestricted/i, 'unrestricted'],
  [/is banned/i, 'banned'],
  [/is restricted/i, 'restricted'],
  [/is suspended/i, 'suspended'],
  [/is rebalanced/i, 'rebalanced'],
]

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/<[^>]+>/g, '').trim()
const meta = (html, prop) => html.match(new RegExp(`property="${prop}" content="([^"]*)"`))?.[1]

// La date est dans l'adresse (ex. banned-and-restricted-august-10-2026) ; sinon on garde la date du sitemap.
export function dateFromSlug(link) {
  const m = link.match(new RegExp(`(${MONTHS.join('|')})-(\\d{1,2})-(\\d{4})`))
  return m ? new Date(Date.UTC(Number(m[3]), MONTHS.indexOf(m[1]), Number(m[2]))).toISOString() : null
}

// Résumé en tête d'article : <strong> ou <b>Format</b> puis « <auto-card …>Carte</auto-card> is banned. » (ou « No changes »).
// Renvoie les changements et la liste de tous les formats cités, dans l'ordre de l'annonce.
export function parseChanges(html) {
  const body = html.slice(html.indexOf('class="article-body'))
  const summary = body.slice(0, body.search(/<h2/) > 0 ? body.search(/<h2/) : undefined)
  const changes = []
  const formats = []
  let format = null
  for (const m of summary.matchAll(/<(?:strong|b)>([^<]+)<\/(?:strong|b)>|<auto-card[^>]*>([^<]+)<\/auto-card>([^<]*)/g)) {
    if (m[1]) {
      format = decode(m[1]).replace(/:$/, '')
      // Les autres intertitres en gras (date d'effet, sommaire…) ne sont pas des formats.
      if (!/date|contents/i.test(format)) formats.push(format)
    }
    else if (format) {
      const status = STATUS.find(([re]) => re.test(m[3]))?.[1]
      if (status) changes.push({ format, card: decode(m[2]), status })
    }
  }
  return { changes, formats: formats.filter((f, i) => formats.indexOf(f) === i) }
}

async function loadJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return null
  }
}

async function arts(names) {
  const out = new Map()
  for (let i = 0; i < names.length; i += 75) {
    await sleep(120)
    const res = await fetch('https://api.scryfall.com/cards/collection', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ identifiers: names.slice(i, i + 75).map((name) => ({ name })) }),
    })
    if (!res.ok) continue
    for (const c of (await res.json()).data) {
      const face = c.image_uris ? c : c.card_faces?.[0] || c
      out.set(c.name.toLowerCase(), face.image_uris?.art_crop || null)
      out.set(c.name.split(' // ')[0].toLowerCase(), face.image_uris?.art_crop || null)
    }
  }
  return out
}

export async function fetchBans() {
  const current = await loadJson(OUTPUT)
  const known = new Map((current?.announcements || []).map((a) => [a.link, a]))

  const xml = await (await fetch(SITEMAP, { headers, signal: AbortSignal.timeout(30000) })).text()
  const entries = [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)]
    .filter(([, link]) => /\/en\/news\/announcements\/[^/]*banned-and-restricted/.test(link))
    .map(([, link, lastmod]) => ({ link, lastmod, date: dateFromSlug(link) || lastmod }))
    .filter((e) => Date.now() - new Date(e.date) <= KEEP_MS)

  const announcements = []
  for (const e of entries) {
    const cached = known.get(e.link)
    // Une annonce déjà lue n'est relue que si Wizards l'a modifiée depuis.
    if (cached && cached.lastmod === e.lastmod && cached.parser === PARSER) {
      announcements.push(cached)
      continue
    }
    await sleep(300)
    const res = await fetch(e.link, { headers, signal: AbortSignal.timeout(20000) }).catch(() => null)
    if (!res?.ok) continue
    const html = await res.text()
    const { changes, formats } = parseChanges(html)
    announcements.push({
      parser: PARSER,
      link: e.link,
      lastmod: e.lastmod,
      date: e.date,
      title: decode(meta(html, 'og:title') || ''),
      description: decode(meta(html, 'og:description') || ''),
      author: decode(html.match(/class="css-IqqMm">([^<]+)</)?.[1] || 'Wizards of the Coast'),
      formats,
      changes,
    })
  }

  if (!announcements.length) {
    console.warn('[bans] Aucune annonce trouvée, fichier conservé')
    return
  }

  const art = await arts([...new Set(announcements.flatMap((a) => a.changes.map((c) => c.card)))])
  announcements.forEach((a) => a.changes.forEach((c) => (c.art = art.get(c.card.toLowerCase()) || null)))
  announcements.sort((a, b) => new Date(b.date) - new Date(a.date))

  await mkdir(fileURLToPath(new URL('../public/data/', import.meta.url)), { recursive: true })
  // banDate : date de la dernière annonce, utilisée par le filtre « ban » des pages metagame.
  await writeFile(OUTPUT, JSON.stringify({ updatedAt: new Date().toISOString(), banDate: announcements[0].date, announcements }))
  console.log(`[bans] ${announcements.length} annonces officielles sur 1 an (dernière : ${announcements[0].title})`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fetchBans().catch((e) => console.error('[bans]', e.message))
