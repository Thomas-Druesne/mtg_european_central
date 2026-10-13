import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { fetchAll } from './fetch-rss.js'
import { fetchSpoilers } from './fetch-spoilers.js'
import { fetchBans } from './fetch-bans.js'
import { fetchRules } from './fetch-rules.js'
import { fetchMetagame } from './fetch-metagame.js'
import { fetchGoldfishMeta } from './fetch-goldfish-meta.js'
import { fetchTournaments } from './fetch-tournaments.js'
import { fetchSets } from './fetch-sets.js'
import { fetchHeadlines } from './fetch-headlines.js'
import { SCHEDULE, lastHour, lastSlot, nextHour, nextSlot } from './feeds.js'

const updatedAt = async (file) => {
  try {
    const data = JSON.parse(await readFile(fileURLToPath(new URL(`../public/data/${file}`, import.meta.url)), 'utf8'))
    return new Date(data.updatedAt || 0)
  } catch {
    return new Date(0)
  }
}

// Chaque tâche a son verrou : un passage ne démarre pas tant que le précédent n'est pas fini
// (le 1er remplissage du metagame peut durer plus d'une heure).
const job = (name, task) => {
  let running = false
  return async (options) => {
    if (running) return console.warn(`[scheduler] ${name} : passage précédent encore en cours, créneau ignoré`)
    running = true
    try {
      await task(options)
    } catch (e) {
      console.error(`[${name}]`, e.message)
    } finally {
      running = false
    }
  }
}

const articles = job('rss', () => fetchAll())
const spoilers = job('spoilers', () => fetchSpoilers())
const bans = job('bans', () => fetchBans())
const sets = job('sets', () => fetchSets())
const headlines = job('headlines', () => fetchHeadlines())
const metagame = job('metagame', async ({ force = false } = {}) => {
  // fetchRules ne télécharge que si la dernière vérification date de plus d'une semaine
  await fetchRules().catch((e) => console.error('[rules]', e.message))
  await fetchGoldfishMeta().catch((e) => console.error('[metagame]', e.message))
  await fetchMetagame({ force })
  await fetchTournaments().catch((e) => console.error('[tournaments]', e.message))
})

// Exécute `run` à chaque créneau (voir SCHEDULE dans feeds.js), puis replanifie : le délai est recalculé à chaque fois, sans dérive.
const at = (next, run) => {
  const wait = next() - Date.now()
  setTimeout(async () => {
    await run({ force: true })
    at(next, run)
  }, Math.max(wait, 1000))
}

// Au démarrage : rattrapage des créneaux manqués (machine éteinte…).
const startup = async () => {
  if ((await updatedAt('spoilers.json')) < lastHour()) await spoilers()
  if ((await updatedAt('articles.json')) < lastHour()) await articles()
  if ((await updatedAt('bans.json')) < lastSlot(SCHEDULE.bans)) await bans()
  if ((await updatedAt('headlines.json')) < lastSlot(SCHEDULE.headlines)) await headlines()
  if ((await updatedAt('sets.json')) < lastSlot(SCHEDULE.sets)) await sets()
  await metagame() // fetchMetagame vérifie lui-même son créneau, format par format
}

startup()
at(nextHour, spoilers)
at(nextHour, articles)
at(() => nextSlot(SCHEDULE.bans), bans)
at(() => nextSlot(SCHEDULE.headlines), headlines)
at(() => nextSlot(SCHEDULE.sets), sets)
at(() => nextSlot(SCHEDULE.metagame), metagame)
console.log('[scheduler] Heure de Paris : articles et spoilers chaque heure, metagame + decklists + collection chaque jour à 6 h, bans chaque lundi à 17 h 05, grosses news chaque lundi à 7 h, règles chaque semaine')
