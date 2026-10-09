import { LEGAL } from './formats'
import { createStore } from './localStore'
import { lookupCards } from './scryfall'

// Cartes possédées : { [id Scryfall]: fiche de la carte }, gardées dans le navigateur.
const store = createStore('mtg-collection', {})
// Version de la fiche : une fiche plus ancienne est complétée depuis Scryfall (refreshOwned).
export const VERSION = 3
const DAY = 24 * 3600 * 1000

export const useOwned = store.use

// Fiche gardée pour filtrer la collection sans rappeler Scryfall (carte Scryfall complète en entrée).
// Cartes à deux faces : coût, types et texte des deux faces, force/endurance de la face avant.
const snapshot = (c) => {
  const faces = c.card_faces || [c]
  const front = faces[0]
  return {
    v: VERSION,
    id: c.id,
    name: c.name,
    set: c.set,
    setName: c.set_name,
    released: c.released_at,
    number: c.collector_number,
    rarity: c.rarity,
    colors: c.colors || front.colors || [],
    identity: c.color_identity || [],
    cmc: c.cmc,
    manaCost: c.mana_cost ?? faces.map((f) => f.mana_cost || '').join(' // '),
    type: c.type_line || front.type_line || '',
    text: c.oracle_text ?? faces.map((f) => f.oracle_text || '').join('\n'),
    power: front.power ?? null,
    toughness: front.toughness ?? null,
    keywords: c.keywords || [],
    formats: Object.keys(c.legalities || {}).filter((k) => LEGAL.includes(c.legalities[k])),
    image: c.image_uris?.normal || front.image_uris?.normal,
    // Prix moyen en euros (foil si la carte n'existe qu'en foil), rafraîchi une fois par jour.
    eur: Number(c.prices?.eur || c.prices?.eur_foil || c.prices?.eur_etched || 0),
    priced: Date.now(),
  }
}

export const toggleOwned = (card) => {
  const next = { ...store.get() }
  if (next[card.id]) delete next[card.id]
  else next[card.id] = snapshot(card)
  store.set(next)
}

// Complète les fiches d'une ancienne version et met à jour les prix de plus d'un jour.
export async function refreshOwned() {
  const old = Object.values(store.get()).filter((c) => c.v !== VERSION || !(Date.now() - c.priced < DAY))
  if (!old.length) return
  const found = await lookupCards(old.map((c) => ({ id: c.id })))
  const next = { ...store.get() }
  for (const c of old) if (found.has(c.id) && next[c.id]) next[c.id] = snapshot(found.get(c.id))
  store.set(next)
}
