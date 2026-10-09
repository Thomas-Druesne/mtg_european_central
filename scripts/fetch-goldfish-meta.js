import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { metagameFormats } from '../src/data/metagame.js'

// Formats Arena : MTGTop8 ne les suit pas, on prend l'instantané publié par MTGGoldfish (robots.txt l'autorise).
// Pas d'historique deck par deck : la page affiche les parts telles quelles, sans filtre de période.
const FORMATS = metagameFormats.filter((f) => f.goldfish && !f.top8)
const headers = { 'User-Agent': 'MTG-European-Central/1.0' }
const COLORS = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const decode = (s) => s.replace(/&#39;/g, '’').replace(/&amp;/g, '&').replace(/&quot;/g, '"').trim()

export function parseTiles(html) {
  return html
    .split("<div class='archetype-tile' id=")
    .slice(1)
    .map((tile) => ({
      name: decode(tile.match(/<span class='deck-price-paper'>\s*<a [^>]*>([^<]+)<\/a>/)?.[1] || ''),
      card: decode(tile.match(/aria-label='Image of ([^']+)'/)?.[1] || '') || null,
      colors: (tile.match(/aria-label='colors: ([^']*)'/)?.[1] || '').split(' ').map((c) => COLORS[c]).filter(Boolean),
      share: Number(tile.match(/metagame-percentage[\s\S]*?statistic-value'>\s*([\d.]+)%/)?.[1] || 0),
      count: Number(tile.match(/statistic-value-extra-data'>\s*\((\d+)\)/)?.[1] || 0),
    }))
    .filter((a) => a.name)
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

export async function fetchGoldfishMeta() {
  await mkdir(fileURLToPath(new URL('../public/data/metagame/', import.meta.url)), { recursive: true })
  for (const f of FORMATS) {
    await sleep(1000)
    const res = await fetch(`https://www.mtggoldfish.com/metagame/${f.goldfish}/full`, { headers, signal: AbortSignal.timeout(30000) })
    if (!res.ok) {
      console.warn(`[metagame] ${f.name} : HTTP ${res.status}`)
      continue
    }
    const tiles = parseTiles(await res.text())
    const art = await arts([...new Set(tiles.map((a) => a.card).filter(Boolean))])
    const archetypes = tiles.map((a) => ({ ...a, art: art.get(a.card?.toLowerCase()) || null }))
    await writeFile(
      fileURLToPath(new URL(`../public/data/metagame/${f.slug}.json`, import.meta.url)),
      JSON.stringify({ updatedAt: new Date().toISOString(), source: 'MTGGoldfish', snapshot: true, archetypes }),
    )
    console.log(`[metagame] ${f.name} : ${archetypes.reduce((n, a) => n + a.count, 0)} decks, ${archetypes.length} archétypes (MTGGoldfish)`)
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fetchGoldfishMeta().catch((e) => console.error('[metagame]', e.message))
