export const DAY_MS = 24 * 3600 * 1000

// Un deck est « Nouveau » pendant ses 3 premiers jours.
export const NEW_DAYS = 3

export const EMPTY_FILTER = { format: '', player: '', days: 0, colors: [], colorMode: 'include' }

/** Le deck passe-t-il le filtre ? (`now` en paramètre pour rester testable.) */
export function matchesDeck(deck, f, now = Date.now()) {
  if (f.format && deck.formatKey !== f.format) return false
  if (f.player && !(deck.player || '').toLowerCase().includes(f.player.trim().toLowerCase())) return false
  if (f.days && now - deck.ts > f.days * DAY_MS) return false
  if (f.colors.length) {
    const own = deck.colors || []
    const ok = f.colorMode === 'exact' ? own.length === f.colors.length && f.colors.every((c) => own.includes(c)) : f.colors.every((c) => own.includes(c))
    if (!ok) return false
  }
  return true
}

export const SORTS = {
  recent: (a, b) => b.ts - a.ts,
  oldest: (a, b) => a.ts - b.ts,
  name: (a, b) => a.title.localeCompare(b.title) || b.ts - a.ts,
}
