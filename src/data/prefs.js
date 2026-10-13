import { createStore } from './localStore'

// Préférences d'affichage des decks (page Compte → Préférences d'affichage), gardées dans ce navigateur.
export const DEFAULT_PREFS = { view: 'grid', group: 'type', sort: 'name', extras: { mana: false, price: false, set: false } }
const store = createStore('mtg-display', DEFAULT_PREFS)
export const usePrefs = () => {
  const p = store.use()
  return { ...DEFAULT_PREFS, ...p, extras: { ...DEFAULT_PREFS.extras, ...p.extras } }
}
export const savePrefs = (changes) => store.set({ ...store.get(), ...changes })
