import { useEffect, useState } from 'react'

// Toutes les éditions correspondant à la saisie (nom ou syntaxe Scryfall), la plus récente d'abord, pendant la frappe.
export default function useCardSearch(query) {
  const [state, setState] = useState({ q: '', list: [], error: false })
  const q = query.trim()
  useEffect(() => {
    if (q.length < 2) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      fetch(`https://api.scryfall.com/cards/search?unique=prints&order=released&dir=desc&q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.status === 404 ? { data: [] } : r.ok ? r.json() : Promise.reject(new Error(r.status))))
        .then((r) => setState({ q, list: r.data, error: false }))
        .catch((e) => e.name !== 'AbortError' && setState({ q, list: [], error: true }))
    }, 250)
    return () => (clearTimeout(timer), ctrl.abort())
  }, [q])
  return { ...state, pending: q.length >= 2 && state.q !== q, active: q.length >= 2 }
}
