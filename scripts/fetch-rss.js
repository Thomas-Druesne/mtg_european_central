import Parser from 'rss-parser'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { feeds, MAX_AGE_DAYS, MAX_ARTICLES } from './feeds.js'
import { translateMany } from './translate.js'
import { fetchWizards } from './fetch-wizards.js'
import { fillImages } from './og-image.js'

const OUTPUT = fileURLToPath(new URL('../public/data/articles.json', import.meta.url))
const MAX_AGE_MS = MAX_AGE_DAYS * 24 * 60 * 60 * 1000

const parser = new Parser({
  timeout: 15000,
  headers: { 'User-Agent': 'MTG-European-Central/1.0' },
  customFields: { item: [['media:content', 'media'], ['media:thumbnail', 'thumb']] },
})

const findImage = (item) =>
  item.enclosure?.url ||
  item.media?.$?.url ||
  item.thumb?.$?.url ||
  (item['content:encoded'] || item.content || '').match(/<img[^>]+src=["']([^"']+)/)?.[1] ||
  null

// Certains flux (Card Kingdom, Draftsim) couvrent aussi d'autres jeux : on ne garde que Magic.
const NON_MTG = /riftbound|pok[eé]mon|lorcana|one piece|flesh and blood|star wars unlimited|yu-?gi-?oh|digimon|gundam|dragon ball|union arena|weiss schwarz|altered tcg|sorcery: contested/i
const textOf = (v) => (typeof v === 'string' ? v : v?.original || v?._ || '')

export const isMtg = (title, categories = []) => !NON_MTG.test([title, ...categories].map(textOf).join(' '))

const toArticle = (item, source) => ({
  id: item.guid || item.link,
  title: item.title?.trim(),
  link: item.link,
  source,
  category: item.categories?.[0]?.trim?.() || 'News',
  author: item.creator || item.author || source,
  date: item.isoDate || item.pubDate || null,
  image: findImage(item),
})

async function loadPrevious() {
  try {
    return JSON.parse(await readFile(OUTPUT, 'utf8')).articles || []
  } catch {
    return []
  }
}

// Seules les sources actuelles sont gardées : un flux retiré de feeds.js disparaît aussi des articles déjà enregistrés.
const SOURCES = new Set([...feeds.map((f) => f.name), 'Wizards of the Coast'])
const isRecent = (a) => a.date && Date.now() - new Date(a.date) <= MAX_AGE_MS

export async function fetchAll() {
  const results = await Promise.allSettled(
    feeds.map(async ({ name, url }) => {
      const feed = await parser.parseURL(url)
      return feed.items.filter((item) => isMtg(item.title, item.categories)).map((item) => toArticle(item, name))
    }),
  )

  results.forEach((r, i) => {
    if (r.status === 'rejected') console.warn(`[rss] ${feeds[i].name} : ${r.reason.message}`)
  })

  const previous = await loadPrevious()
  const official = await fetchWizards({ maxAgeMs: MAX_AGE_MS, known: new Set(previous.map((a) => a.link)) }).catch((e) => {
    console.warn(`[rss] Wizards of the Coast : ${e.message}`)
    return []
  })
  const fresh = [...results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])), ...official]

  const seen = new Set()
  const articles = [...fresh, ...previous]
    .filter((a) => SOURCES.has(a.source) && a.title && a.link && isRecent(a) && isMtg(a.title, [a.category]) && !seen.has(a.link) && seen.add(a.link))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, MAX_ARTICLES)

  if (!articles.length) {
    console.warn('[rss] Aucun article récent, fichier conservé')
    return
  }

  await fillImages(articles)

  const toTranslate = articles.flatMap((a) => [a.title, a.category]).filter((v) => typeof v === 'string')
  const translations = await translateMany(toTranslate)
  const tr = (v) => (typeof v === 'string' ? translations.get(v) : v)
  const translated = articles.map((a) => ({ ...a, title: tr(a.title), category: tr(a.category) }))

  await mkdir(fileURLToPath(new URL('../public/data/', import.meta.url)), { recursive: true })
  await writeFile(OUTPUT, JSON.stringify({ updatedAt: new Date().toISOString(), articles: translated }, null, 2))
  console.log(`[rss] ${translated.length} articles sur ${MAX_AGE_DAYS} jours (${new Date().toLocaleTimeString('fr-FR')})`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fetchAll()
