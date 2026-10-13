import { TYPES } from './decklist'

// Regroupement et tri des cartes d'un deck selon les préférences d'affichage.
const RARITY = ['mythic', 'rare', 'uncommon', 'common', 'special', 'bonus']
const COLOR_ORDER = ['W', 'U', 'B', 'R', 'G']

// Clé de groupe d'une carte ; `order` sert à classer les groupes entre eux.
const KEYS = {
  type: (c) => ({ key: c.type, order: TYPES.indexOf(c.type) === -1 ? 99 : TYPES.indexOf(c.type) }),
  subtype: (c) => ({ key: c.subtype || '', order: c.subtype ? 0 : 1 }),
  rarity: (c) => ({ key: c.rarity || '', order: RARITY.indexOf(c.rarity) === -1 ? 99 : RARITY.indexOf(c.rarity) }),
  color: (c) => {
    const own = c.colors || []
    const key = own.length === 0 ? 'C' : own.length > 1 ? 'multi' : own[0]
    return { key, order: key === 'multi' ? 5 : key === 'C' ? 6 : COLOR_ORDER.indexOf(key) }
  },
  identity: (c) => {
    const own = [...(c.identity || [])].sort((a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b))
    return { key: own.join('') || 'C', order: own.length ? own.length : 99 }
  },
  mv: (c) => ({ key: String(Math.floor(c.cmc || 0)), order: Math.floor(c.cmc || 0) }),
  set: (c) => ({ key: c.setName || '', order: 0 }),
  artist: (c) => ({ key: c.artist || '', order: 0 }),
  none: () => ({ key: 'all', order: 0 }),
}

const byName = (a, b) => a.name.localeCompare(b.name)
export const SORT_FNS = {
  name: byName,
  mv: (a, b) => (a.cmc || 0) - (b.cmc || 0) || byName(a, b),
  price: (a, b) => (b.eur || 0) - (a.eur || 0) || byName(a, b),
  rarity: (a, b) => (RARITY.indexOf(a.rarity) + 100) % 100 - ((RARITY.indexOf(b.rarity) + 100) % 100) || byName(a, b),
  color: (a, b) => KEYS.color(a).order - KEYS.color(b).order || byName(a, b),
}

/** [{ key, cards }] : groupes classés, cartes triées ; les groupes sans clé (inconnu) en dernier. */
export function groupCards(cards, by, sort) {
  const keyOf = KEYS[by] || KEYS.type
  const groups = new Map()
  for (const c of cards) {
    const { key, order } = keyOf(c)
    if (!groups.has(key)) groups.set(key, { key, order, cards: [] })
    groups.get(key).cards.push(c)
  }
  return [...groups.values()]
    .sort((a, b) => a.order - b.order || a.key.localeCompare(b.key))
    .map((g) => ({ ...g, cards: g.cards.sort(SORT_FNS[sort] || byName) }))
}
