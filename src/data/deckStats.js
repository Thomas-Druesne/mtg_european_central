// Statistiques d'une decklist. Fonctions pures : entrée = cartes du deck principal { qty, type, cmc, manaCost, rarity, eur, produced, name }.
// ('type' vient de src/data/decklist.js : creature, instant, land… ; les terrains sont exclus de la courbe de mana.)
export const COLORS = ['W', 'U', 'B', 'R', 'G']
export const CURVE_MAX = 7 // la dernière colonne regroupe « 7 et plus »
export const RARITIES = ['common', 'uncommon', 'rare', 'mythic']
// Les éphémères et rituels sont des « sorts » ; le reste (créatures, artefacts, enchantements…) reste en jeu.
const SPELLS = ['instant', 'sorcery']

// Symboles de mana d'un coût : {W/U} compte pour W et U, {2/W} et {W/P} pour W ; le générique ({2}, {X}) est ignoré.
export const pipsOf = (cost = '') =>
  (cost.match(/\{[^}]+\}/g) || []).flatMap((s) => (s.match(/[WUBRG]/g) || []).concat(s === '{C}' ? ['C'] : []))

// Probabilité hypergéométrique d'avoir exactement k terrains parmi `hand` cartes piochées dans un paquet de `deck` cartes dont `lands` terrains.
const choose = (n, k) => {
  if (k < 0 || k > n) return 0
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i
  return r
}
export const landOdds = (deck, lands, hand = 7) => Array.from({ length: hand + 1 }, (_, k) => (choose(lands, k) * choose(deck - lands, hand - k)) / choose(deck, hand))

// Valeur en euros d'une liste de cartes { qty, eur }.
export const priceOf = (cards) => cards.reduce((sum, c) => sum + (c.eur || 0) * c.qty, 0)

export function deckStats(main) {
  const count = (cards) => cards.reduce((n, c) => n + c.qty, 0)
  const lands = main.filter((c) => c.type === 'land')
  const spells = main.filter((c) => c.type !== 'land')

  const curve = Array.from({ length: CURVE_MAX + 1 }, () => ({ permanents: 0, spells: 0, cards: [] }))
  for (const c of spells) {
    const slot = curve[Math.min(Math.floor(c.cmc || 0), CURVE_MAX)]
    slot[SPELLS.includes(c.type) ? 'spells' : 'permanents'] += c.qty
    slot.cards.push(c)
  }

  const pips = Object.fromEntries([...COLORS, 'C'].map((k) => [k, 0]))
  for (const c of spells) for (const p of pipsOf(c.manaCost)) pips[p] += c.qty
  const sources = Object.fromEntries([...COLORS, 'C'].map((k) => [k, 0]))
  for (const c of main) for (const k of new Set(c.produced || [])) if (k in sources) sources[k] += c.qty

  const total = count(main)
  const price = priceOf(main)
  return {
    total,
    unique: main.length,
    lands: count(lands),
    avgMv: spells.length ? spells.reduce((sum, c) => sum + (c.cmc || 0) * c.qty, 0) / count(spells) : 0,
    curve,
    types: Object.entries(Object.groupBy(main, (c) => c.type)).map(([type, cards]) => ({ type, count: count(cards) })),
    pips,
    sources,
    rarities: Object.fromEntries(RARITIES.map((r) => [r, count(main.filter((c) => c.rarity === r))])),
    price,
    expensive: main.filter((c) => c.eur).sort((a, b) => b.eur - a.eur).slice(0, 5),
    opening: total > 7 ? landOdds(total, count(lands)) : null,
  }
}
