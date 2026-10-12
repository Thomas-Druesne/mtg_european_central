import { createStore } from './localStore'

// Profil affiché sur la page Compte, gardé dans le navigateur (pas encore de serveur de comptes).
const store = createStore('mtg-profile', {})
export const useProfile = store.use
export const COLORS = ['accent', '#0013E9', '#1f8a4c', '#7a1fa2', '#c4208f', '#0b7285', '#2b2f3a']
export const EMBLEMS = ['W', 'U', 'B', 'R', 'G', 'C']

// Pseudo : lettres, chiffres, tiret et underscore seulement.
export const cleanHandle = (v) => v.replace(/[^\w-]/g, '').slice(0, 24)

export const saveProfile = (changes) => store.set({ ...store.get(), ...changes })
// Date d'arrivée : fixée à la première visite.
export const ensureJoined = () => {
  if (!store.get().joined) saveProfile({ joined: Date.now() })
}
