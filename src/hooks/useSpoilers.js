import { useMemo } from 'react'
import useData from './useData'

const EMPTY = { updatedAt: null, sets: [] }

export default function useSpoilers() {
  const { data, loading, error } = useData('/data/spoilers.json', EMPTY)
  const sets = useMemo(() => data.sets || [], [data])

  const latest = useMemo(
    () =>
      sets
        .flatMap((set) => set.cards.map((card) => ({ ...card, setName: set.name, setCode: set.code, setIcon: set.icon })))
        .sort((a, b) => new Date(b.previewedAt) - new Date(a.previewedAt)),
    [sets],
  )

  return { sets, latest, updatedAt: data.updatedAt, loading, error }
}
