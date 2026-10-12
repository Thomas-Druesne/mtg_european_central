import { useEffect, useState } from 'react'

// Les données sont mises à jour côté serveur toutes les heures : on revérifie souvent (fichiers statiques légers)
// et au retour sur l'onglet, pour que la page d'accueil affiche la mise à jour sans rechargement.
const REFRESH_MS = 5 * 60 * 1000

export default function useData(path, empty) {
  const [state, setState] = useState({ data: empty, loading: true, error: null })

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`${path}?t=${Date.now()}`)
        if (!res.ok) throw new Error(res.status)
        setState({ data: await res.json(), loading: false, error: null })
      } catch (e) {
        setState((s) => ({ ...s, loading: false, error: e.message }))
      }
    }

    load()
    const id = setInterval(load, REFRESH_MS)
    const onVisible = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [path])

  return state
}
