import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { SCHEDULE, lastSlot } from './feeds.js'
import { metagameFormats } from '../src/data/metagame.js'

// Metagame de chaque format couvert par MTGTop8 (pas de robots.txt restrictif), construit à partir des decks classés.
// Chaque deck = [jour, index d'archétype, id, joueur, index de tournoi, place] : la page recalcule les parts
// sur 7 à 365 jours et liste les decks de chaque archétype (decklist chargée à la demande).
const FORMATS = metagameFormats.filter((f) => f.top8)
const outputOf = (slug) => fileURLToPath(new URL(`../public/data/metagame/${slug}.json`, import.meta.url))
const BANS = fileURLToPath(new URL('../public/data/bans.json', import.meta.url))
const DAY = 24 * 60 * 60 * 1000
const KEEP_DAYS = 365
const DELAY_MS = 500
const MAX_LISTS = 300 // listes représentatives par format et par passage (ensuite : seulement les nouveaux archétypes)
const RECENT_DAYS = 60 // un archétype vu une ou deux fois il y a longtemps garde ses couleurs devinées, sans image
const headers = { 'User-Agent': 'MTG-European-Central/1.0' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const GUILDS = {
  WU: 'Azorius', UB: 'Dimir', BR: 'Rakdos', RG: 'Gruul', GW: 'Selesnya',
  WB: 'Orzhov', UR: 'Izzet', BG: 'Golgari', RW: 'Boros', GU: 'Simic',
}
const COLOR_WORDS = {
  white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G',
  azorius: 'WU', dimir: 'UB', rakdos: 'BR', gruul: 'RG', selesnya: 'GW', orzhov: 'WB', izzet: 'UR', golgari: 'BG', boros: 'RW', simic: 'GU',
  esper: 'WUB', grixis: 'UBR', jund: 'BRG', naya: 'RGW', bant: 'GWU', abzan: 'WBG', jeskai: 'URW', sultai: 'BGU', mardu: 'RWB', temur: 'GUR',
}
const ORDER = 'WUBRG'
const sortColors = (cs) => [...new Set(cs)].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b))

// "UW Control", "uw control" et "Azorius Control" désignent le même archétype.
export function normalizeName(raw) {
  let name = raw.replace(/\s+/g, ' ').replace(/^mono[- ]?/i, 'Mono ').trim()
  const code = name.match(/^([wubrg]{2})\b(.*)$/i)
  if (code) {
    const key = sortColors(code[1].toUpperCase()).join('')
    const guild = GUILDS[key] || GUILDS[key.split('').reverse().join('')]
    if (guild) name = guild + code[2]
  }
  return name
    .replace(/\bsac\b/i, 'Sacrifice')
    .replace(/(\d)c\b/gi, '$1C')
    .replace(/(^|\s)(\S)/g, (m, sp, c) => sp + c.toUpperCase())
}

export function colorsFromName(name) {
  const lower = name.toLowerCase()
  const found = Object.entries(COLOR_WORDS).filter(([w]) => new RegExp(`\\b${w}\\b`).test(lower)).flatMap(([, c]) => c.split(''))
  return sortColors(found)
}

// Noms de format dans les annonces Banned & Restricted de Wizards (bans.json) pour chaque format du site.
const BAN_NAMES = { 'Duel Commander': ['Commander', 'Duel Commander'], 'Commander (cEDH)': ['Commander'] }
export function banDateFor(bans, formatName) {
  const names = BAN_NAMES[formatName] || [formatName]
  const hit = (bans?.announcements || []).find((a) => a.changes.some((c) => names.includes(c.format)))
  return hit?.date || null
}

const fmt = (d) => `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`

async function searchPage(format, page, start, end) {
  const body = new URLSearchParams({
    current_page: String(page), format, date_start: fmt(start), date_end: fmt(end),
    'compet_check[P]': '1', 'compet_check[M]': '1', 'compet_check[C]': '1', 'compet_check[R]': '1',
  })
  await sleep(DELAY_MS)
  const res = await fetch('https://www.mtgtop8.com/search', { method: 'POST', body, headers, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`HTTP ${res.status} search page ${page}`)
  const html = new TextDecoder('latin1').decode(await res.arrayBuffer())
  const total = Number(html.match(/(\d+) decks? matching/)?.[1] || 0)
  // Une ligne de tableau par deck ; chaque champ est cherché dans sa ligne (un champ absent ne décale pas les autres).
  const decks = html.split('<tr class=hover_tr>').slice(1).flatMap((row) => {
    const id = row.match(/deck_ref\[\d+\] value=(\d+)/)?.[1]
    const name = row.match(/event\?e=\d+&d=\d+&f=\w+>([^<]+)<\/a>/)?.[1]
    const date = row.match(/<td class=S11>(\d\d)\/(\d\d)\/(\d\d)<\/td>/)
    if (!id || !name || !date) return []
    return [{
      id,
      name,
      day: `20${date[3]}-${date[2]}-${date[1]}`,
      player: row.match(/class=player[^>]*>([^<]*)</)?.[1]?.trim() || '',
      eventId: row.match(/<td class=S11><a href=event\?e=(\d+)&f=\w+>/)?.[1] || '',
      event: row.match(/<td class=S11><a href=event\?e=\d+&f=\w+>([^<]+)<\/a>/)?.[1]?.trim() || '',
      rank: row.match(/<td class=S12 align=center>([^<]*)<\/td>/)?.[1]?.trim() || '',
    }]
  })
  return { total, decks }
}

// « 58 players - 07/10/26 » en tête de la page du tournoi ; null si non indiqué (ligues, tournois sans effectif).
async function eventPlayers(id, format) {
  await sleep(DELAY_MS)
  try {
    const res = await fetch(`https://www.mtgtop8.com/event?e=${id}&f=${format}`, { headers, signal: AbortSignal.timeout(20000) })
    if (!res.ok) return undefined // retenté au prochain passage
    const html = new TextDecoder('latin1').decode(await res.arrayBuffer())
    return Number(html.match(/(\d+) players/)?.[1]) || null
  } catch {
    return undefined
  }
}

async function decklist(id) {
  await sleep(DELAY_MS)
  const res = await fetch(`https://www.mtgtop8.com/mtgo?d=${id}`, { headers, signal: AbortSignal.timeout(20000) })
  if (!res.ok) return []
  const main = (await res.text()).split(/\r?\nSideboard/)[0]
  return [...main.matchAll(/^(\d+) (.+)$/gm)].map((m) => ({ qty: Number(m[1]), name: m[2].trim() }))
}

async function scryfall(names) {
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
      const card = { name: c.name, colors: c.colors || face.colors || [], type: c.type_line, cmc: c.cmc, art: face.image_uris?.art_crop || null }
      out.set(c.name.toLowerCase(), card)
      out.set(c.name.split(' // ')[0].toLowerCase(), card)
    }
  }
  return out
}

// Carte emblématique = la carte qui donne son nom à l'archétype (le commandant en Duel Commander/cEDH),
// sinon le sort non-terrain le plus joué (à égalité, le plus cher en mana).
export function signature(list, cards, name = '') {
  const spells = list
    .map((l) => ({ ...l, card: cards.get(l.name.toLowerCase()) }))
    .filter((l) => l.card && !/\bLand\b/.test(l.card.type))
  spells.sort((a, b) => b.qty - a.qty || b.card.cmc - a.card.cmc)
  const key = cards.get(name.toLowerCase()) || spells[0]?.card
  return {
    card: key?.name || null,
    art: key?.art || null,
    colors: sortColors(spells.flatMap((l) => l.card.colors)),
  }
}

async function loadJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return null
  }
}

async function fetchFormat({ name: formatName, slug, top8 }, force) {
  const OUTPUT = outputOf(slug)
  const current = await loadJson(OUTPUT)
  // Fichier d'avant l'ajout des joueurs et tournois (events = [id, nom, joueurs]) : toute l'année est reprise une fois.
  const migrated = Array.isArray(current?.events?.[0])
  if (!force && migrated && new Date(current.updatedAt) >= lastSlot(SCHEDULE.metagame)) return

  // Reprend les decks connus, ne retélécharge que les derniers jours.
  const known = new Map()
  const eventInfo = new Map(migrated ? current.events.map(([id, name, players]) => [id, { name, players }]) : [])
  if (migrated) {
    current.decks.forEach(([day, a, id, player, e, rank]) =>
      known.set(id, { id, day, name: normalizeName(current.archetypes[a].name), player, eventId: current.events[e][0], rank }),
    )
  }
  const end = new Date()
  const lastDay = migrated && current.decks.reduce((m, d) => (d[0] > m ? d[0] : m), '')
  const start = lastDay ? new Date(+new Date(lastDay) - 3 * DAY) : new Date(+end - KEEP_DAYS * DAY)

  for (let page = 1, pages = 1; page <= pages; page++) {
    const { total, decks } = await searchPage(top8, page, start, end)
    pages = Math.ceil(total / 25)
    if (!decks.length) break
    for (const { event, ...d } of decks) {
      known.set(d.id, { ...d, name: normalizeName(d.name) })
      if (!eventInfo.has(d.eventId)) eventInfo.set(d.eventId, { name: event, players: undefined })
    }
    if (page % 50 === 0) console.log(`[metagame] ${formatName} : page ${page}/${pages}`)
  }

  const limit = new Date(+end - KEEP_DAYS * DAY).toISOString().slice(0, 10)
  const decks = [...known.values()].filter((d) => d.day >= limit)
  if (!decks.length) {
    console.warn(`[metagame] ${formatName} : aucun deck récupéré, fichier conservé`)
    return
  }

  // Infos d'archétype (couleurs, carte emblématique) : reprises du fichier, sinon tirées d'une liste récente.
  const previous = new Map((current?.archetypes || []).map((a) => [a.name, a]))
  const byName = new Map()
  for (const d of decks) {
    const g = byName.get(d.name) || { name: d.name, count: 0, latest: d }
    g.count++
    if (d.day > g.latest.day) g.latest = d
    byName.set(d.name, g)
  }
  // Les archétypes sans image sont traités du plus récent au plus ancien : ceux affichés sur 7-60 jours d'abord.
  const recent = new Date(+end - RECENT_DAYS * DAY).toISOString().slice(0, 10)
  const missing = [...byName.values()]
    .filter((g) => !previous.get(g.name)?.art && (g.count >= 3 || g.latest.day >= recent))
    .sort((a, b) => b.latest.day.localeCompare(a.latest.day) || b.count - a.count)
    .slice(0, MAX_LISTS)
  const lists = []
  for (const g of missing) lists.push([g.name, await decklist(g.latest.id)])
  const cards = await scryfall([...new Set(lists.flatMap(([name, l]) => [name, ...l.map((c) => c.name)]))])
  const found = new Map(lists.map(([name, l]) => [name, signature(l, cards, name)]))

  const archetypes = [...byName.keys()].map((name) => {
    const info = found.get(name) || previous.get(name) || {}
    return {
      name,
      card: info.card || null,
      art: info.art || null,
      colors: info.colors?.length ? info.colors : colorsFromName(name),
    }
  })
  const index = new Map(archetypes.map((a, i) => [a.name, i]))
  // Nombre de joueurs de chaque nouveau tournoi (page du tournoi), pour les couronnes des tournois de plus de 16.
  const eventIds = [...new Set(decks.map((d) => d.eventId))]
  for (const id of eventIds) {
    const info = eventInfo.get(id)
    if (info && info.players === undefined) info.players = await eventPlayers(id, top8)
  }
  const events = eventIds.map((id) => [id, eventInfo.get(id)?.name || '', eventInfo.get(id)?.players ?? null])
  const eventIndex = new Map(eventIds.map((id, i) => [id, i]))
  const bans = await loadJson(BANS)

  await mkdir(fileURLToPath(new URL('../public/data/metagame/', import.meta.url)), { recursive: true })
  await writeFile(
    OUTPUT,
    JSON.stringify({
      updatedAt: end.toISOString(),
      source: 'MTGTop8',
      banDate: banDateFor(bans, formatName),
      archetypes,
      events,
      decks: decks.map((d) => [d.day, index.get(d.name), d.id, d.player, eventIndex.get(d.eventId), d.rank]),
    }),
  )
  console.log(`[metagame] ${formatName} : ${decks.length} decks, ${archetypes.length} archétypes`)
}

// Formats traités l'un après l'autre pour ménager MTGTop8 ; `only` = slugs à traiter (tous par défaut).
export async function fetchMetagame({ force = false, only = [] } = {}) {
  for (const format of FORMATS.filter((f) => !only.length || only.includes(f.slug))) {
    await fetchFormat(format, force).catch((e) => console.error(`[metagame] ${format.name} :`, e.message))
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  fetchMetagame({ force: args.includes('--force'), only: args.filter((a) => !a.startsWith('--')) })
}
