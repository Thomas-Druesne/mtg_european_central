export const feeds = [
  { name: 'MTGGoldfish', url: 'https://www.mtggoldfish.com/feed' },
  { name: 'EDHREC', url: 'https://edhrec.com/articles/feed/' },
  { name: 'MTG Arena Zone', url: 'https://mtgazone.com/news/feed/' },
  { name: 'Draftsim', url: 'https://draftsim.com/feed/' },
  { name: 'Star City Games', url: 'https://articles.starcitygames.com/feed/' },
  { name: 'Card Kingdom', url: 'https://blog.cardkingdom.com/feed/' },
]

export const MAX_AGE_DAYS = 30
export const MAX_ARTICLES = 300
// Heures de récupération quotidienne (heure locale de la machine). Les spoilers, eux, sont récupérés toutes les heures.
export const SCHEDULE = { articles: 6, sets: 6, metagame: 6, bans: 17 }
// Grosses news du carrousel : chaque lundi (jour 1) à 7 h, après la récupération des articles de 6 h.
export const HEADLINES = { day: 1, hour: 7 }

// Dernier créneau passé à l'heure donnée : une donnée plus ancienne est à rafraîchir.
export function lastRefreshSlot(hour, now = new Date()) {
  const slot = new Date(now)
  slot.setHours(hour, 0, 0, 0)
  if (slot > now) slot.setDate(slot.getDate() - 1)
  return slot
}

// Dernier créneau hebdomadaire passé (jour de la semaine 0 = dimanche … 6 = samedi).
export function lastWeeklySlot(day, hour, now = new Date()) {
  const slot = lastRefreshSlot(hour, now)
  while (slot.getDay() !== day) slot.setDate(slot.getDate() - 1)
  return slot
}
