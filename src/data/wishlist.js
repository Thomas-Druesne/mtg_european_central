import { createStore } from './localStore'
import { snapshot } from './collection'

// Liste de souhaits : { [id Scryfall]: fiche de la carte + qty }, gardée dans le navigateur.
const store = createStore('mtg-wishlist', {})
export const useWishlist = store.use
export const wishCount = (list) => Object.values(list).reduce((n, c) => n + c.qty, 0)

export const addWish = (card, qty = 1) => {
  const old = store.get()[card.id]
  store.set({ ...store.get(), [card.id]: { ...snapshot(card), qty: (old?.qty || 0) + qty } })
}

export const setWishQty = (id, qty) => {
  const next = { ...store.get() }
  if (next[id]) next[id] = { ...next[id], qty: Math.max(1, Math.min(999, qty)) }
  store.set(next)
}

export const removeWish = (id) => {
  const next = { ...store.get() }
  delete next[id]
  store.set(next)
}

export const clearWishlist = () => store.set({})

export const wishText = (list) =>
  Object.values(list)
    .map((c) => `${c.qty} ${c.name}`)
    .join('\n')
