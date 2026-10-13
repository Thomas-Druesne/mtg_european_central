import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const API = 'https://api.scryfall.com'
const OUTPUT = fileURLToPath(new URL('../public/data/spoilers.json', import.meta.url))
const SET_TYPES = ['expansion', 'core', 'masters', 'draft_innovation', 'commander', 'funny']
const RECENT_DAYS = 30
const MAX_SETS = 6
const MAX_PAGES = 3
const DELAY_MS = 120
// Taille officielle des sets pas encore sortis, à renseigner quand Wizards l'annonce (code Scryfall → nombre de cartes).
// Avant la sortie, Scryfall ne compte que les cartes déjà révélées : son total n'est fiable qu'une fois le set sorti.
const SET_SIZES = {}

const headers = { 'User-Agent': 'MTG-European-Central/1.0', Accept: 'application/json' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function get(url, tries = 0) {
  await sleep(DELAY_MS)
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) })
  if (res.status === 404) return null
  // Trop d'appels : on attend ce que Scryfall demande (sinon 10 s) puis on réessaie, 3 fois au plus
  if (res.status === 429 && tries < 3) {
    await sleep((Number(res.headers.get('retry-after')) || 10) * 1000)
    return get(url, tries + 1)
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  return res.json()
}

async function getSpoilerSets() {
  const { data } = await get(`${API}/sets`)
  const limit = Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000
  return data
    .filter((s) => SET_TYPES.includes(s.set_type) && !s.digital && s.released_at && new Date(s.released_at) >= limit)
    .sort((a, b) => new Date(b.released_at) - new Date(a.released_at))
    .slice(0, MAX_SETS)
}

const imageOf = (card) => card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal || null

const toCard = (card) => ({
  id: card.id,
  name: card.name,
  number: card.collector_number,
  rarity: card.rarity,
  image: imageOf(card),
  previewedAt: card.preview?.previewed_at || card.released_at,
  previewed: Boolean(card.preview?.previewed_at), // faux : carte d'une extension déjà complète, sans annonce datée
  source: card.preview?.source || null,
  sourceUri: card.preview?.source_uri || null,
  url: card.scryfall_uri,
})

async function getSetCards(code) {
  const cards = []
  let url = `${API}/cards/search?q=${encodeURIComponent(`e:${code}`)}&unique=prints&order=set`
  for (let page = 0; url && page < MAX_PAGES; page++) {
    const list = await get(url)
    if (!list) break
    cards.push(...list.data.map(toCard))
    url = list.has_more ? list.next_page : null
  }
  return cards
    .filter((c) => c.image)
    .sort((a, b) => new Date(b.previewedAt) - new Date(a.previewedAt) || a.number.localeCompare(b.number, undefined, { numeric: true }))
}

export async function fetchSpoilers() {
  const sets = await getSpoilerSets()
  const result = []

  for (const set of sets) {
    try {
      const cards = await getSetCards(set.code)
      if (!cards.length) continue
      result.push({
        code: set.code,
        name: set.name,
        releasedAt: set.released_at,
        icon: set.icon_svg_uri,
        total: SET_SIZES[set.code] ?? (new Date(set.released_at) <= new Date() ? set.card_count : null),
        url: set.scryfall_uri,
        cards,
      })
    } catch (e) {
      console.warn(`[spoilers] ${set.name} : ${e.message}`)
    }
  }

  if (!result.length) {
    console.warn('[spoilers] Aucune extension récupérée, fichier conservé')
    return
  }

  await mkdir(fileURLToPath(new URL('../public/data/', import.meta.url)), { recursive: true })
  await writeFile(OUTPUT, JSON.stringify({ updatedAt: new Date().toISOString(), sets: result }))
  const count = result.reduce((n, s) => n + s.cards.length, 0)
  console.log(`[spoilers] ${result.length} extensions, ${count} cartes (${new Date().toLocaleTimeString('fr-FR')})`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fetchSpoilers().catch((e) => console.error('[spoilers]', e.message))
