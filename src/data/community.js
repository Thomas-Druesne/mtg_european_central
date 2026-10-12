import { createStore } from './localStore'

// J'aime et commentaires sur les decks de la page « Decks », gardés dans ce navigateur (pas encore de serveur de comptes :
// ils ne sont visibles que par cet utilisateur).
// ponytail: stockage local ; à brancher sur une API quand les comptes existeront, pour partager j'aime et commentaires.

// J'aime : { [clé du deck]: fiche du deck } — la fiche permet d'afficher l'onglet « aimés » sans recharger les formats.
const likeStore = createStore('mtg-deck-likes', {})
export const useLikes = likeStore.use

export const toggleLike = (deck) => {
  const next = { ...likeStore.get() }
  if (next[deck.key]) delete next[deck.key]
  else {
    next[deck.key] = { ...deck, liked: Date.now() }
  }
  likeStore.set(next)
}

// Commentaires : { [clé du deck]: [{ id, author, text, ts }] }
const commentStore = createStore('mtg-deck-comments', {})
export const useComments = commentStore.use

export const addComment = (key, author, text) => {
  const all = commentStore.get()
  const comment = { id: crypto.randomUUID(), author, text: text.trim().slice(0, 1000), ts: Date.now() }
  if (comment.text) commentStore.set({ ...all, [key]: [...(all[key] || []), comment] })
}

export const deleteComment = (key, id) => {
  const all = commentStore.get()
  const rest = (all[key] || []).filter((c) => c.id !== id)
  const next = { ...all }
  if (rest.length) next[key] = rest
  else delete next[key]
  commentStore.set(next)
}

// Vues : { [clé du deck]: nombre d'ouvertures de la decklist depuis cette page }
const viewStore = createStore('mtg-deck-views', {})
export const useViews = viewStore.use
export const addView = (key) => viewStore.set({ ...viewStore.get(), [key]: (viewStore.get()[key] || 0) + 1 })
