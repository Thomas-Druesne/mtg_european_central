import { createStore } from './localStore'

// Profil affiché sur la page Compte, gardé dans le navigateur (pas encore de serveur de comptes).
const store = createStore('mtg-profile', {})
export const useProfile = store.use
export const COLORS = ['accent', '#0013E9', '#1f8a4c', '#7a1fa2', '#c4208f', '#0b7285', '#2b2f3a']

// Image choisie par l'utilisateur, réduite (côté max) et gardée en JPEG dans le profil : localStorage est limité à quelques Mo.
export function readImage(file, maxSide) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image'))
    }
    img.src = url
  })
}

// Pseudo : lettres, chiffres, tiret et underscore seulement.
export const cleanHandle = (v) => v.replace(/[^\w-]/g, '').slice(0, 24)

export const saveProfile = (changes) => store.set({ ...store.get(), ...changes })
// Date d'arrivée : fixée à la première visite.
export const ensureJoined = () => {
  if (!store.get().joined) saveProfile({ joined: Date.now() })
}
