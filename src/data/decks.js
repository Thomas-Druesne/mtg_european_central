import { countCards, parseDecklist, serializeDecklist } from './decklist'
import { COMMANDER_FORMATS, isLegalIn } from './formats'
import { createStore } from './localStore'
import { findCard, lookupCards } from './scryfall'

// Decks de l'utilisateur : { [id]: deck }, gardés dans le navigateur comme la Collection.
const store = createStore('mtg-decks', {})
export const useDecks = store.use

const ORDER = 'WUBRG'
const artOf = (c) => c?.image_uris?.art_crop || c?.card_faces?.[0]?.image_uris?.art_crop || null

/**
 * Construit le deck à partir du formulaire : couleurs, illustration et nombre de cartes tirés de Scryfall.
 * Illustration = le commandant, sinon le sort le plus joué. Renvoie aussi les noms non reconnus.
 */
export async function buildDeck(form, previous) {
  const [main = [], side = []] = parseDecklist(form.text)
  const extra = [form.commander, form.companion].map((n) => n.trim()).filter(Boolean)
  const found = await lookupCards([...new Set([...main, ...side].map((c) => c.name).concat(extra))])
  const unknown = [...main, ...side].map((c) => c.name).concat(extra).filter((n) => !findCard(found, n))

  // Cartes (commandant et compagnon compris) non légales dans le format choisi.
  const illegal = [
    ...new Set(
      [...main, ...side]
        .map((c) => c.name)
        .concat(extra)
        .map((n) => findCard(found, n))
        .filter((card) => card && !isLegalIn(card.legalities, form.format))
        .map((card) => card.name),
    ),
  ]

  const commander = form.commander.trim() && findCard(found, form.commander.trim())
  const spells = main
    .map((c) => ({ ...c, card: findCard(found, c.name) }))
    .filter((c) => c.card && !/\bLand\b/.test(c.card.type_line))
    .sort((a, b) => b.qty - a.qty || b.card.cmc - a.card.cmc)
  const key = commander || spells[0]?.card
  const colors = commander
    ? commander.color_identity
    : [...new Set(main.flatMap((c) => findCard(found, c.name)?.color_identity || []))]

  const now = new Date().toISOString()
  return {
    deck: {
      ...previous, // description, favori, illustration choisie…
      id: previous?.id || crypto.randomUUID(),
      created: previous?.created || now,
      updated: now,
      name: form.name.trim(),
      format: form.format,
      commander: commander?.name || form.commander.trim(),
      companion: form.companion.trim(),
      bracket: form.bracket,
      folder: form.folder,
      visibility: form.visibility,
      text: form.text,
      colors: colors.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)),
      // Illustration choisie à la main (setDeckArt) : gardée tant que la carte reste dans le deck.
      ...(previous?.artCustom && [...main, ...side].map((c) => findCard(found, c.name)?.name).concat(commander?.name).includes(previous.artCard)
        ? { art: previous.art, artCard: previous.artCard }
        : { art: artOf(key), artCard: key?.name || null, artCustom: false }),
      count: countCards(main) + (commander && !main.some((c) => findCard(found, c.name) === commander) ? 1 : 0),
      sideCount: countCards(side),
      mainNames: main.map((c) => findCard(found, c.name)?.name || c.name),
      sideNames: side.map((c) => findCard(found, c.name)?.name || c.name),
    },
    unknown: [...new Set(unknown)],
    illegal,
  }
}

/**
 * Construit puis enregistre le deck, sauf si une carte n'est pas légale dans son format : rien n'est alors enregistré.
 * Toutes les modifications de format ou de liste passent par ici.
 */
export async function trySaveDeck(form, previous) {
  const result = await buildDeck(form, previous)
  const saved = !result.illegal.length
  if (saved) {
    const { deck } = result
    // Historique : chaque changement de liste ou de format garde l'état précédent (pour l'annuler) et la liste des cartes touchées.
    if (previous && (previous.text !== form.text || previous.format !== form.format)) {
      const entry = { ts: Date.now(), text: previous.text, format: previous.format, commander: previous.commander || '', bracket: previous.bracket || '', changes: diffText(previous.text, form.text) }
      if (previous.format !== form.format) entry.formatTo = form.format
      deck.history = [entry, ...(previous.history || [])].slice(0, HISTORY_MAX)
    }
    saveDeck(deck)
  }
  return { ...result, saved }
}

const HISTORY_MAX = 50

// Cartes ajoutées (+) ou retirées (−) entre deux listes : [variation, nom, réserve ?].
export function diffText(before, after) {
  const counts = (text) => {
    const [main = [], side = []] = parseDecklist(text || '')
    return new Map([...main.map((c) => ['m' + c.name, c.qty]), ...side.map((c) => ['s' + c.name, c.qty])])
  }
  const a = counts(before)
  const b = counts(after)
  return [...new Set([...a.keys(), ...b.keys()])]
    .map((k) => [(b.get(k) || 0) - (a.get(k) || 0), k.slice(1), k[0] === 's'])
    .filter(([delta]) => delta)
}

// Formulaire complet d'un deck existant avec une nouvelle liste / un nouveau format (le commandant n'a de sens qu'en format à commandant).
export const deckForm = (deck, text, format, extra = {}) => {
  const withCommander = COMMANDER_FORMATS.includes(format)
  return {
    ...deck,
    folder: deck.folder || '',
    visibility: deck.visibility || 'public',
    companion: deck.companion || '',
    text,
    format,
    commander: withCommander ? deck.commander || '' : '',
    bracket: withCommander ? deck.bracket : '',
    ...extra,
  }
}
export const rebuildDeck = (deck, text, format = deck.format, extra) => trySaveDeck(deckForm(deck, text, format, extra), deck)

// Annule la dernière modification : liste, format et commandant reviennent à l'état gardé dans l'historique.
export async function undoDeck(id) {
  const deck = store.get()[id]
  const [last, ...rest] = deck?.history || []
  if (!last) return false
  const { deck: restored } = await buildDeck(deckForm(deck, last.text, last.format, { commander: last.commander, bracket: last.bracket }), deck)
  saveDeck({ ...restored, history: rest })
  return true
}

// Ajoute des exemplaires d'une carte à un deck (menu « Ajouter à un autre deck »).
export function addCardToDeck(id, name, qty = 1) {
  const deck = store.get()[id]
  const [main = [], side = []] = parseDecklist(deck.text || '')
  const found = main.find((c) => c.name.toLowerCase() === name.toLowerCase())
  const next = found ? main.map((c) => (c === found ? { ...c, qty: c.qty + qty } : c)) : [...main, { qty, name }]
  return rebuildDeck(deck, serializeDecklist(next, side))
}

export const saveDeck = (deck) => store.set({ ...store.get(), [deck.id]: deck })

// Modifie quelques champs sans recalculer le deck (description…).
export const updateDeck = (id, patch) => {
  const all = store.get()
  store.set({ ...all, [id]: { ...all[id], ...patch, updated: new Date().toISOString() } })
}

// Illustration du deck tirée d'une de ses cartes.
export async function setDeckArt(id, name) {
  const card = findCard(await lookupCards([name]), name)
  if (card) updateDeck(id, { art: artOf(card), artCard: card.name, artCustom: true })
}

export const toggleFavorite = (id) => {
  const all = store.get()
  store.set({ ...all, [id]: { ...all[id], favorite: !all[id].favorite } })
}

export const deleteDeck = (id) => {
  const next = { ...store.get() }
  delete next[id]
  store.set(next)
}

// Dossiers : { [id]: { id, name } }. Supprimer un dossier remet ses decks hors dossier.
const folderStore = createStore('mtg-deck-folders', {})
export const useFolders = folderStore.use

export const createFolder = (name) => {
  const id = crypto.randomUUID()
  folderStore.set({ ...folderStore.get(), [id]: { id, name: name.trim() } })
  return id
}

export const deleteFolder = (id) => {
  const next = { ...folderStore.get() }
  delete next[id]
  folderStore.set(next)
  store.set(Object.fromEntries(Object.entries(store.get()).map(([k, d]) => [k, d.folder === id ? { ...d, folder: '' } : d])))
}
