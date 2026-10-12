import { useEffect, useState } from 'react'

// Noms de cartes Scryfall pendant la frappe, pour les champs de recherche « ajouter une carte ».
export default function useAutocomplete(query) {
  const [names, setNames] = useState([])
  const q = query.trim()
  useEffect(() => {
    if (q.length < 2) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      fetch(`https://api.scryfall.com/cards/autocomplete?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { data: [] }))
        .then((r) => setNames(r.data))
        .catch(() => {})
    }, 250)
    return () => (clearTimeout(timer), ctrl.abort())
  }, [q])
  return q.length < 2 ? [] : names
}
