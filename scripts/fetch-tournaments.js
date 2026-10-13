import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { metagameFormats } from '../src/data/metagame.js'

// Principaux tournois européens des 6 derniers mois, tirés des fichiers metagame (donc de MTGTop8) : aucune requête de plus.
// Un tournoi est européen si son nom indique un pays d'Europe « @ Lieu (Ville, Pays) » ou « European… » ; majeur s'il réunit
// au moins MIN_PLAYERS joueurs (ou MIN_CHAMPIONSHIP pour un championnat / des nationaux).
const FORMATS = metagameFormats.filter((f) => f.top8)
const OUTPUT = fileURLToPath(new URL('../public/data/tournaments.json', import.meta.url))
const DAY = 24 * 60 * 60 * 1000
const MONTHS = 6
const MIN_PLAYERS = 150
const MIN_CHAMPIONSHIP = 90
const MAX = 30
const COUNTRIES =
  'Italy|France|Spain|Germany|Netherlands|Belgium|Poland|Portugal|United Kingdom|UK|England|Scotland|Wales|Ireland|Austria|Switzerland|Czech Republic|Czechia|Denmark|Sweden|Norway|Finland|Greece|Hungary|Romania|Bulgaria|Croatia|Slovenia|Slovakia|Serbia|Estonia|Latvia|Lithuania|Luxembourg|Ukraine|Turkey|Malta|Cyprus|Iceland'
const EUROPE = new RegExp(`\\((?:[^()]*,\\s*)?(?:${COUNTRIES})\\)|europe|eurofest`, 'i')
const CHAMPIONSHIP = /national|championship|champions? cup|regional|european/i
const decode = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '’')
    .trim()

export const isEurope = (name) => EUROPE.test(name)
export const isMajor = (name, players) => players >= MIN_PLAYERS || (players >= MIN_CHAMPIONSHIP && CHAMPIONSHIP.test(name))

// `files` : [{ format, data }] ; renvoie les tournois majeurs européens depuis `since` (AAAA-MM-JJ), du plus récent au plus ancien.
export function pickTournaments(files, since) {
  const out = []
  for (const { format, data } of files) {
    if (!data?.decks) continue
    // Jour d'un tournoi = jour le plus récent de ses decks.
    const day = new Map()
    for (const d of data.decks) if (!day.has(d[4]) || d[0] > day.get(d[4])) day.set(d[4], d[0])
    data.events.forEach(([id, rawName, players], i) => {
      const name = decode(rawName)
      if (!players || day.get(i) < since || !isEurope(name) || !isMajor(name, players)) return
      out.push({ id, date: day.get(i), format: format.name, slug: format.slug, name, players, url: `https://www.mtgtop8.com/event?e=${id}&f=${format.top8}` })
    })
  }
  // Un même tournoi publié deux fois (deux fiches) : on garde la plus fournie.
  const unique = new Map()
  for (const e of out) {
    const key = [e.date, e.slug, e.name].join('|')
    if (!unique.has(key) || unique.get(key).players < e.players) unique.set(key, e)
  }
  return [...unique.values()].sort((a, b) => b.date.localeCompare(a.date) || b.players - a.players).slice(0, MAX)
}

export async function fetchTournaments() {
  const files = []
  for (const format of FORMATS) {
    try {
      const path = fileURLToPath(new URL(`../public/data/metagame/${format.slug}.json`, import.meta.url))
      files.push({ format, data: JSON.parse(await readFile(path, 'utf8')) })
    } catch {
      /* format pas encore récupéré */
    }
  }
  const since = new Date(Date.now() - MONTHS * 30.5 * DAY).toISOString().slice(0, 10)
  const events = pickTournaments(files, since)
  await writeFile(OUTPUT, JSON.stringify({ updatedAt: new Date().toISOString(), source: 'MTGTop8', events }))
  console.log(`[tournaments] ${events.length} tournois européens majeurs depuis ${since}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) fetchTournaments().catch((e) => console.error('[tournaments]', e.message))
