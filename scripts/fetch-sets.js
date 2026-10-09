import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Collection : liste de tous les sets (public/data/sets.json) et cartes de chaque set (public/data/sets/<code>.json).
// Seuls les sets nouveaux ou dont le nombre de cartes a changé sont retéléchargés : le 1er passage prend
// quelques minutes, les suivants seulement quelques secondes.
const API = 'https://api.scryfall.com'
const DIR = fileURLToPath(new URL('../public/data/sets/', import.meta.url))
const OUTPUT = fileURLToPath(new URL('../public/data/sets.json', import.meta.url))
const DELAY_MS = 500 // la recherche Scryfall est limitée à ~2 appels par seconde (429 au-delà)
const COLUMN_OF = { expansion: 'standard', core: 'standard', commander: 'commander', promo: 'promo' }

const headers = { 'User-Agent': 'MTG-European-Central/1.0', Accept: 'application/json' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function get(url, tries = 0) {
  await sleep(DELAY_MS)
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) })
  if (res.status === 404) return null
  // Trop d'appels : on attend ce que Scryfall demande (sinon 10 s) puis on réessaie, 3 fois au plus
  if (res.status === 429 && tries < 3) {
    await sleep((Number(res.headers.get('retry-after')) || 10) * 1000)
    return get(url, tries + 1)
  }
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  return res.json()
}

// Cartes d'un set triées par numéro de collection (pages de 175 cartes).
async function setCards(code) {
  const cards = []
  let url = `${API}/cards/search?q=${encodeURIComponent(`e:${code}`)}&order=set&unique=prints&include_extras=true&include_variations=true`
  while (url) {
    const page = await get(url)
    if (!page) break
    for (const c of page.data) {
      const face = c.image_uris ? c : c.card_faces?.[0] || {}
      cards.push({ id: c.id, name: c.name, number: c.collector_number, rarity: c.rarity, image: face.image_uris?.normal })
    }
    url = page.has_more ? page.next_page : null
  }
  return cards
}

export async function fetchSets() {
  const previous = new Map()
  try {
    JSON.parse(await readFile(OUTPUT, 'utf8')).sets.forEach((s) => previous.set(s.code, s.count))
  } catch {
    /* premier passage */
  }

  // Les jetons ne sont pas des cartes : exclus. Ordre Scryfall = du plus récent au plus ancien.
  const sets = (await get(`${API}/sets`)).data
    .filter((s) => s.set_type !== 'token' && s.card_count > 0)
    .map((s) => ({
      code: s.code,
      name: s.name,
      date: s.released_at,
      count: s.card_count,
      icon: s.icon_svg_uri,
      column: COLUMN_OF[s.set_type] || 'other',
    }))

  await mkdir(DIR, { recursive: true })
  const exists = async (code) => readFile(`${DIR}${code}.json`).then(() => true, () => false)
  let updated = 0
  for (const s of sets) {
    if (previous.get(s.code) === s.count && (await exists(s.code))) continue
    try {
      await writeFile(`${DIR}${s.code}.json`, JSON.stringify(await setCards(s.code)))
      updated++
      if (updated % 50 === 0) console.log(`[sets] ${updated} sets mis à jour…`)
    } catch (e) {
      console.error(`[sets] ${s.code} :`, e.message)
      await rm(`${DIR}${s.code}.json`, { force: true }) // fichier absent = retenté au prochain passage
    }
  }

  await writeFile(OUTPUT, JSON.stringify({ updatedAt: new Date().toISOString(), sets }))
  console.log(`[sets] ${sets.length} sets, ${updated} mis à jour`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fetchSets()
