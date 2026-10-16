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
export const snapshot = (c, finish = 'nonfoil') => {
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
    eur: Number((finish === 'foil' && c.prices?.eur_foil) || (finish === 'etched' && c.prices?.eur_etched) || c.prices?.eur || c.prices?.eur_foil || c.prices?.eur_etched || 0),
    priced: Date.now(),
    finishes: c.finishes || [],
  }
}

// Exemplaires et détails d'une entrée (ajoutés depuis la fenêtre d'ajout) ; les entrées cochées d'un clic valent 1 exemplaire.
export const qtyOf = (c) => c.qty || 1

// Ajoute des exemplaires d'une édition : si elle est déjà dans la collection, les quantités s'additionnent.
export const addOwned = (card, details) => {
  const next = { ...store.get() }
  const old = next[card.id]
  next[card.id] = { ...snapshot(card, details.finish), ...details, qty: (old ? qtyOf(old) : 0) + details.qty }
  store.set(next)
}

// Ajoute des exemplaires d'une carte (détails de l'entrée conservés) ; la crée si elle n'est pas encore possédée.
export const addCopies = (card, n, folder = '') => {
  const next = { ...store.get() }
  next[card.id] = next[card.id] ? { ...next[card.id], qty: qtyOf(next[card.id]) + n } : { ...snapshot(card), qty: n, folder }
  store.set(next)
}

// Retire des exemplaires ; l'entrée disparaît quand il n'en reste plus.
export const removeCopies = (id, n) => {
  const next = { ...store.get() }
  if (!next[id]) return
  const left = qtyOf(next[id]) - n
  if (left > 0) next[id] = { ...next[id], qty: left }
  else delete next[id]
  store.set(next)
}

// Fixe le nombre d'exemplaires d'une carte possédée (au moins 1 : pour la retirer, voir removeCopies).
export const setCopies = (id, n) => {
  const next = { ...store.get() }
  if (next[id]) store.set({ ...next, [id]: { ...next[id], qty: Math.max(1, Math.floor(n)) } })
}

// Autre édition choisie pour une carte possédée : quantité et détails suivent.
export const swapOwned = (oldId, card) => {
  const next = { ...store.get() }
  const old = next[oldId]
  if (!old) return
  delete next[oldId]
  next[card.id] = { ...old, ...snapshot(card, old.finish), qty: qtyOf(old) + (next[card.id] ? qtyOf(next[card.id]) : 0) }
  store.set(next)
}

// Dossiers de la collection : { [id]: { id, name } }. Supprimer un dossier remet ses cartes hors dossier.
const folderStore = createStore('mtg-coll-folders', {})
export const useCollFolders = folderStore.use

export const createCollFolder = (name) => {
  const id = crypto.randomUUID()
  folderStore.set({ ...folderStore.get(), [id]: { id, name: name.trim() } })
  return id
}

export const deleteCollFolder = (id) => {
  const next = { ...folderStore.get() }
  delete next[id]
  folderStore.set(next)
  moveToFolder(Object.values(store.get()).filter((c) => c.folder === id).map((c) => c.id), '')
}

const mapOwned = (ids, change) => {
  const next = { ...store.get() }
  for (const id of ids) if (next[id]) next[id] = change(next[id])
  store.set(next)
}
export const moveToFolder = (ids, folder) => mapOwned(ids, (c) => ({ ...c, folder }))

export const removeOwned = (ids) => {
  const next = { ...store.get() }
  for (const id of ids) delete next[id]
  store.set(next)
}

export const clearCollection = () => store.set({})

// Complète les fiches d'une ancienne version et met à jour les prix de plus d'un jour.
export async function refreshOwned() {
  const old = Object.values(store.get()).filter((c) => c.v !== VERSION || !(Date.now() - c.priced < DAY))
  if (!old.length) return
  const found = await lookupCards(old.map((c) => ({ id: c.id })))
  const next = { ...store.get() }
  for (const c of old) if (found.has(c.id) && next[c.id]) next[c.id] = { ...next[c.id], ...snapshot(found.get(c.id), next[c.id].finish) }
  store.set(next)
}
