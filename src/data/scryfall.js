// Données de la Collection, générées chaque jour à 6 h par scripts/fetch-sets.js (mises en cache le temps de la session).
const cache = new Map()

export const COLUMNS = ['standard', 'commander', 'other', 'promo']

const once = (url) => {
  if (!cache.has(url)) {
    const load = fetch(url).then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
    cache.set(url, load.catch((e) => (cache.delete(url), Promise.reject(e))))
  }
  return cache.get(url)
}

// Tous les sets, du plus récent au plus ancien.
export const loadSets = () => once('/data/sets.json').then((d) => d.sets)

// Toutes les cartes d'un set, triées par numéro de collection.
export const loadSetCards = (code) => once(`/data/sets/${code}.json`)

// Cartes Scryfall complètes, 75 par appel. Entrées : noms ou identifiants ({ id } / { name }).
// Clés de la Map : id, « set/numéro », nom en minuscules et nom de la face avant (« fire » pour « Fire // Ice »).
export async function lookupCards(items) {
  const ids = items.map((x) => (typeof x === 'string' ? { name: x } : x))
  const found = new Map()
  for (let i = 0; i < ids.length; i += 75) {
    const res = await fetch('https://api.scryfall.com/cards/collection', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ identifiers: ids.slice(i, i + 75) }),
    })
    if (!res.ok) continue
    for (const c of (await res.json()).data) {
      found.set(c.id, c)
      found.set(`${c.set}/${c.collector_number}`, c)
      found.set(c.name.toLowerCase(), c)
      found.set(c.name.split(' // ')[0].toLowerCase(), c)
    }
  }
  return found
}
export const findCard = (found, name) => found.get(name.toLowerCase()) || found.get(name.split(' // ')[0].toLowerCase())

// Chaque mot tapé doit apparaître (sans tenir compte des accents ni des majuscules).
const fold = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
export const matchesWords = (query, ...fields) => {
  const text = fold(fields.join(' '))
  return fold(query).split(/\s+/).filter(Boolean).every((w) => text.includes(w))
}
