import { SCRYFALL_FORMATS } from './formats'
import { findCard, lookupCards } from './scryfall'

// Decklist texte → [deck principal, réserve]. Formats acceptés : « 4 Lightning Bolt », « 4x Lightning Bolt »,
// réserve après une ligne « Sideboard » / « Réserve » (export MTGO, Arena, Moxfield…).
const SIDE = /^\s*(sideboard|réserve|reserve)\s*:?\s*$/im

export const parseDecklist = (text) =>
  text
    .split(SIDE)
    .filter((_, i) => i % 2 === 0) // split garde le mot-clé capturé : on l'écarte
    .slice(0, 2)
    .map((part) => {
      // Une carte écrite sur plusieurs lignes (« 2 Island » puis « 2 Island ») devient une seule ligne de 4.
      const cards = new Map()
      for (const m of part.matchAll(/^\s*(\d+)x?\s+(.+?)\s*$/gim)) {
        const name = m[2].replace(/ \/ /g, ' // ')
        cards.set(name, (cards.get(name) || 0) + Number(m[1]))
      }
      return [...cards].map(([name, qty]) => ({ qty, name }))
    })

// Liste texte à partir du deck principal et de la réserve.
export const serializeDecklist = (main, side) =>
  [...main.map((c) => `${c.qty} ${c.name}`), ...(side.length ? ['', 'Sideboard', ...side.map((c) => `${c.qty} ${c.name}`)] : [])].join('\n')

// Exports pour les autres logiciels, à partir de la liste chargée (cartes avec extension et numéro) :
// Arena : « Deck » puis « 4 Nom (EXT) 123 », réserve après « Sideboard » ; MTGO : « 4 Nom », réserve en lignes « SB: 2 Nom » ; texte : liste simple.
export const EXPORTS = {
  arena: (main, side) => {
    const line = (c) => `${c.qty} ${c.name}${c.set ? ` (${c.set}) ${c.number}` : ''}`
    return ['Deck', ...main.map(line), ...(side.length ? ['', 'Sideboard', ...side.map(line)] : [])].join('\n')
  },
  mtgo: (main, side) => [...main.map((c) => `${c.qty} ${c.name}`), ...(side.length ? ['', ...side.map((c) => `SB: ${c.qty} ${c.name}`)] : [])].join('\n'),
  text: serializeDecklist,
}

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
    const front = card.card_faces?.[0] || card
    return {
      type,
      // Seules les créatures légendaires peuvent être définies comme commandant.
      legendary: line.includes('legendary'),
      id: card.id,
      set: card.set?.toUpperCase(),
      setName: card.set_name,
      artist: card.artist || front.artist,
      // Sous-types (« Human Ninja » dans « Legendary Creature — Human Ninja »), couleurs et identité pour le regroupement.
      subtype: (card.card_faces?.[0]?.type_line || card.type_line).split(' — ')[1] || '',
      colors: card.colors || front.colors || [],
      identity: card.color_identity || [],
      number: card.collector_number,
      image: card.image_uris?.normal || front.image_uris?.normal,
      // Pour les statistiques du deck (src/data/deckStats.js).
      cmc: card.cmc,
      // Cartes à aventure ou à deux faces : on ne compte que le coût de la face avant ; cartes scindées : les deux moitiés.
      manaCost: (card.layout === 'split' ? card.mana_cost : front.mana_cost || card.mana_cost) || '',
      rarity: card.rarity,
      eur: Number(card.prices?.eur || card.prices?.eur_foil || card.prices?.eur_etched || 0),
      produced: card.produced_mana || [],
      // Jetons et emblèmes liés à la carte (Scryfall `all_parts`) : affichés sous le deck.
      tokens: (card.all_parts || []).filter((p) => p.component === 'token').map((p) => p.id),
      legal: Object.fromEntries([...SCRYFALL_FORMATS].map((k) => [k, card.legalities?.[k]])),
    }
  }
  const withInfo = (list) => list.map((c) => ({ ...info(c), ...c }))
  return { main: withInfo(main), side: withInfo(side) }
}

let lists
const embedded = () => (lists ??= fetch('/data/decklists.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})))

// Deck classé (MTGTop8, via le relais /mtgtop8 de vite.config.js) ou deck de l'utilisateur (`text`).
export function loadDeck({ id, text }) {
  const key = text ?? id
  if (!cache.has(key)) {
    const load = (async () => {
      let raw = text
      if (raw === undefined) {
        // Listes embarquées d'abord (scripts/fetch-decklists.js) : en ligne, il n'y a pas de relais.
        raw = (await embedded())[id]
        if (!raw) {
          const res = await fetch(`/mtgtop8/mtgo?d=${id}`)
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          raw = await res.text()
        }
      }
      const [main = [], side = []] = parseDecklist(raw)
      if (!main.length) throw new Error('empty')
      return typed(main, side)
    })()
    cache.set(key, load.catch((e) => (cache.delete(key), Promise.reject(e))))
  }
  return cache.get(key)
}
