import { findCard, lookupCards } from './scryfall'

// Decklist texte → [deck principal, réserve]. Formats acceptés : « 4 Lightning Bolt », « 4x Lightning Bolt »,
// réserve après une ligne « Sideboard » / « Réserve » (export MTGO, Arena, Moxfield…).
const SIDE = /^\s*(sideboard|réserve|reserve)\s*:?\s*$/im

export const parseDecklist = (text) =>
  text
    .split(SIDE)
    .filter((_, i) => i % 2 === 0) // split garde le mot-clé capturé : on l'écarte
    .slice(0, 2)
    .map((part) =>
      [...part.matchAll(/^\s*(\d+)x?\s+(.+?)\s*$/gim)].map((m) => ({ qty: Number(m[1]), name: m[2].replace(/ \/ /g, ' // ') })),
    )

export const countCards = (list) => list.reduce((n, c) => n + c.qty, 0)

// Ordre d'affichage ; une carte va dans le premier type trouvé dans sa ligne de type (« Artifact Creature » → créature).
export const TYPES = ['creature', 'planeswalker', 'battle', 'instant', 'sorcery', 'artifact', 'enchantment', 'land']
const cache = new Map()

// Type, id et image de chaque carte de la liste.
async function typed(main, side) {
  const found = await lookupCards([...new Set([...main, ...side].map((c) => c.name))])
  const info = (c) => {
    const card = findCard(found, c.name)
    if (!card) return { type: 'other' }
    const line = (card.card_faces?.[0]?.type_line || card.type_line).toLowerCase()
    // Les terrains d'abord (terrains-artefacts, Dryad Arbor…), puis le premier type de la liste.
    const type = line.includes('land') ? 'land' : TYPES.find((tp) => line.includes(tp)) || 'other'
    return { type, id: card.id, image: card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal }
  }
  const withInfo = (list) => list.map((c) => ({ ...info(c), ...c }))
  return { main: withInfo(main), side: withInfo(side) }
}

// Deck classé (MTGTop8, via le relais /mtgtop8 de vite.config.js) ou deck de l'utilisateur (`text`).
export function loadDeck({ id, text }) {
  const key = text ?? id
  if (!cache.has(key)) {
    const load = (async () => {
      let raw = text
      if (raw === undefined) {
        const res = await fetch(`/mtgtop8/mtgo?d=${id}`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        raw = await res.text()
      }
      const [main = [], side = []] = parseDecklist(raw)
      if (!main.length) throw new Error('empty')
      return typed(main, side)
    })()
    cache.set(key, load.catch((e) => (cache.delete(key), Promise.reject(e))))
  }
  return cache.get(key)
}
