import { useEffect, useState } from 'react'

const REFRESH_MS = 60 * 60 * 1000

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
    return () => clearInterval(id)
  }, [path])

  return state
}
