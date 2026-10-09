import { matchesWords } from './scryfall.js'

// Filtre de la Collection, appliqué en direct sur les fiches de src/data/collection.js.
export const TYPE_KEYS = ['artifact', 'creature', 'enchantment', 'instant', 'sorcery', 'battle', 'planeswalker', 'land']
const RANGE = { eq: '', min: '', max: '' }

export const EMPTY_FILTER = {
  name: '', text: '', noText: false, set: '', setCode: '', type: '', keyword: '',
  costMust: [], costMay: [], costExact: '',
  colors: [], colorMode: 'any', identity: false,
  types: [], typeMode: 'any',
  mv: RANGE, parity: '', power: RANGE, powerStar: true, toughness: RANGE, toughnessStar: true,
  formats: [], rarities: [],
}

const num = (v) => (v === '' ? null : Number(v))

// Égal / min / max ; une valeur non numérique (« * », « 1+* ») ne passe que si `star` est coché.
function inRange(value, { eq, min, max }, star = false) {
  const [e, lo, hi] = [num(eq), num(min), num(max)]
  if (e === null && lo === null && hi === null) return true
  if (value === null || value === undefined) return false
  const n = Number(value)
  if (Number.isNaN(n)) return star
  return (e === null || n === e) && (lo === null || n >= lo) && (hi === null || n <= hi)
}

// Couleurs présentes dans le coût : {W/U} compte pour W et U, {W/P} pour W, {C} pour l'incolore.
const costSymbols = (cost = '') => new Set((cost.match(/\{[^}]+\}/g) || []).flatMap((s) => s.match(/[WUBRGC]/g) || []))
// « {2}{U}{U} » et « 2uu » deviennent « 2UU ».
const normCost = (cost) => cost.toUpperCase().replace(/[{}/\s]/g, '')

export function matchesFilter(c, f) {
  const colors = (f.identity ? c.identity : c.colors) || []
  const has = (col) => (col === 'C' ? !colors.length : colors.includes(col))
  const symbols = costSymbols(c.manaCost)
  const type = c.type.toLowerCase()
  const text = c.text || ''

  return (
    matchesWords(f.name, c.name, c.number) &&
    matchesWords(f.text, text) &&
    (!f.noText || !text.trim()) &&
    matchesWords(f.set, c.setName, c.set) &&
    (!f.setCode || c.set === f.setCode) &&
    matchesWords(f.type, c.type) &&
    matchesWords(f.keyword, ...(c.keywords || [])) &&
    f.costMust.every((s) => symbols.has(s)) &&
    (!f.costMay.length || [...symbols].every((s) => f.costMay.includes(s) || f.costMust.includes(s))) &&
    (!f.costExact.trim() || normCost(c.manaCost || '') === normCost(f.costExact)) &&
    (!f.colors.length ||
      (f.colorMode === 'all'
        ? f.colors.every(has)
        : f.colorMode === 'only'
          ? (colors.length ? colors.every((col) => f.colors.includes(col)) : f.colors.includes('C'))
          : f.colors.some(has))) &&
    (!f.types.length || (f.typeMode === 'all' ? f.types.every((k) => type.includes(k)) : f.types.some((k) => type.includes(k)))) &&
    inRange(c.cmc, f.mv) &&
    (!f.parity || (Number.isInteger(c.cmc) && (c.cmc % 2 === 0) === (f.parity === 'even'))) &&
    inRange(c.power, f.power, f.powerStar) &&
    inRange(c.toughness, f.toughness, f.toughnessStar) &&
    f.formats.every((k) => (c.formats || []).includes(k)) &&
    (!f.rarities.length || f.rarities.includes(c.rarity))
  )
}
