export const feeds = [
  { name: 'MTGGoldfish', url: 'https://www.mtggoldfish.com/feed' },
  { name: 'EDHREC', url: 'https://edhrec.com/articles/feed/' },
  { name: 'MTG Arena Zone', url: 'https://mtgazone.com/news/feed/' },
  { name: 'Draftsim', url: 'https://draftsim.com/feed/' },
  { name: 'Card Kingdom', url: 'https://blog.cardkingdom.com/feed/' },
]

export const MAX_AGE_DAYS = 30
export const MAX_ARTICLES = 300
// Calendrier des mises à jour, en heure européenne (Europe/Paris, heure d'été comprise), quelle que soit l'heure de la machine.
//   articles et spoilers : toutes les heures pile ; metagame (decklists comprises) et collection : chaque jour à 6 h ;
//   bans : chaque lundi à 17 h 05 ; grosses news du carrousel : chaque lundi à 7 h, après les articles.
export const TZ = 'Europe/Paris'
export const SCHEDULE = {
  metagame: { hour: 6, minute: 0 },
  sets: { hour: 6, minute: 0 },
  bans: { day: 1, hour: 17, minute: 5 },
  headlines: { day: 1, hour: 7, minute: 0 },
}
const HOUR_MS = 60 * 60 * 1000

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
// Date et heure murales à Paris d'un instant.
const wall = (date) => Object.fromEntries(clock.formatToParts(date).map((p) => [p.type, Number(p.value)]))

// Instant où il est y-mo-d h:mi à Paris (mo de 1 à 12 ; les jours hors du mois sont reportés, ex. le 32).
function parisInstant(y, mo, d, h, mi) {
  const wanted = Date.UTC(y, mo - 1, d, h, mi)
  let t = wanted
  // Deux passes : le décalage horaire (1 h ou 2 h) dépend de l'instant lui-même, surtout au changement d'heure.
  for (let k = 0; k < 2; k++) {
    const w = wall(new Date(t))
    t -= Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second) - wanted
  }
  return new Date(t)
}

// Dernier créneau passé : chaque jour à hour:minute, ou chaque semaine ce jour-là (day : 0 = dimanche … 6 = samedi) ; une donnée plus ancienne est à rafraîchir.
export function lastSlot({ hour, minute = 0, day }, now = new Date()) {
  const w = wall(now)
  let d = w.day
  let slot = parisInstant(w.year, w.month, d, hour, minute)
  if (slot > now) slot = parisInstant(w.year, w.month, --d, hour, minute)
  // Jour de la semaine d'une date du calendrier, indépendant du fuseau.
  while (day !== undefined && new Date(Date.UTC(w.year, w.month - 1, d)).getUTCDay() !== day) slot = parisInstant(w.year, w.month, --d, hour, minute)
  return slot
}

// Créneau suivant, à partir du dernier.
export function nextSlot(cfg, now = new Date()) {
  const last = wall(lastSlot(cfg, now))
  return parisInstant(last.year, last.month, last.day + (cfg.day === undefined ? 1 : 7), cfg.hour, cfg.minute ?? 0)
}

// Heure pile (les fuseaux européens sont décalés d'heures entières).
export const lastHour = (now = new Date()) => new Date(Math.floor(now / HOUR_MS) * HOUR_MS)
export const nextHour = (now = new Date()) => new Date(lastHour(now).getTime() + HOUR_MS)
