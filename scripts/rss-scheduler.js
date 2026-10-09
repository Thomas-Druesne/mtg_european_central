import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { fetchAll } from './fetch-rss.js'
import { fetchSpoilers } from './fetch-spoilers.js'
import { fetchBans } from './fetch-bans.js'
import { fetchRules } from './fetch-rules.js'
import { fetchMetagame } from './fetch-metagame.js'
import { fetchGoldfishMeta } from './fetch-goldfish-meta.js'
import { fetchSets } from './fetch-sets.js'
import { fetchHeadlines } from './fetch-headlines.js'
import { HEADLINES, SCHEDULE, lastRefreshSlot, lastWeeklySlot } from './feeds.js'

const HOUR_MS = 60 * 60 * 1000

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
})

// Tous les jours à `hour`:00, puis replanifié (setTimeout recalculé : pas de dérive).
const daily = (hour, run) => {
  const next = lastRefreshSlot(hour)
  next.setDate(next.getDate() + 1)
  setTimeout(async () => {
    await run({ force: true })
    daily(hour, run)
  }, next - Date.now())
}

// Chaque semaine au créneau HEADLINES, replanifié de la même façon.
const weekly = ({ day, hour }, run) => {
  const next = lastWeeklySlot(day, hour)
  next.setDate(next.getDate() + 7)
  setTimeout(async () => {
    await run()
    weekly({ day, hour }, run)
  }, next - Date.now())
}

// Au démarrage : spoilers tout de suite, et rattrapage des créneaux quotidiens manqués (machine éteinte…).
const startup = async () => {
  await spoilers()
  if ((await updatedAt('articles.json')) < lastRefreshSlot(SCHEDULE.articles)) await articles()
  if ((await updatedAt('bans.json')) < lastRefreshSlot(SCHEDULE.bans)) await bans()
  if ((await updatedAt('headlines.json')) < lastWeeklySlot(HEADLINES.day, HEADLINES.hour)) await headlines()
  if ((await updatedAt('sets.json')) < lastRefreshSlot(SCHEDULE.sets)) await sets()
  await metagame() // fetchMetagame vérifie lui-même son créneau, format par format
}

startup()
setInterval(spoilers, HOUR_MS)
daily(SCHEDULE.articles, articles)
daily(SCHEDULE.bans, bans)
daily(SCHEDULE.sets, sets)
daily(SCHEDULE.metagame, metagame)
weekly(HEADLINES, headlines)
console.log(
  `[scheduler] Spoilers toutes les heures, articles à ${SCHEDULE.articles}h, collection à ${SCHEDULE.sets}h, bans à ${SCHEDULE.bans}h, grosses news le lundi à ${HEADLINES.hour}h, metagame à ${SCHEDULE.metagame}h, règles chaque semaine`,
)
