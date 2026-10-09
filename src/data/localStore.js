import { useSyncExternalStore } from 'react'

// Petit magasin persistant dans le navigateur (localStorage), partagé entre composants et onglets.
// ponytail: données par navigateur, pas de compte ; un stockage serveur viendra avec les comptes utilisateurs.
export function createStore(key, empty) {
  const listeners = new Set()
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? empty
    } catch {
      return empty
    }
  }
  let value = read()
  const notify = () => listeners.forEach((l) => l())

  // Autre onglet qui modifie les données : on se resynchronise.
  window.addEventListener('storage', (e) => {
    if (e.key !== key) return
    value = read()
    notify()
  })

  return {
    get: () => value,
    set(next) {
      value = next
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        /* stockage plein ou bloqué : les données restent valables pour la session */
      }
      notify()
    },
    use: () =>
      useSyncExternalStore(
        (l) => {
          listeners.add(l)
          return () => listeners.delete(l)
        },
        () => value,
      ),
  }
}
