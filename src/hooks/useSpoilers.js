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
        // Les vraies annonces d'abord (les plus récentes en tête) ; les cartes sans date d'annonce, comme Star Trek, passent après.
        .sort((a, b) => Boolean(b.previewed) - Boolean(a.previewed) || new Date(b.previewedAt) - new Date(a.previewedAt)),
    [sets],
  )

  return { sets, latest, updatedAt: data.updatedAt, loading, error }
}
