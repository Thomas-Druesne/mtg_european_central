// Vérification rapide du filtre de la Collection : node scripts/check-card-filter.js
import assert from 'node:assert/strict'
import { EMPTY_FILTER, matchesFilter } from '../src/data/cardFilter.js'

const bolt = { name: 'Lightning Bolt', number: '161', set: 'm10', setName: 'Magic 2010', type: 'Instant', text: 'Lightning Bolt deals 3 damage to any target.', manaCost: '{R}', cmc: 1, colors: ['R'], identity: ['R'], power: null, toughness: null, keywords: [], formats: ['modern', 'legacy'], rarity: 'common' }
const tarmo = { name: 'Tarmogoyf', number: '153', set: 'fut', setName: 'Future Sight', type: 'Creature — Lhurgoyf', text: 'Tarmogoyf’s power is equal to…', manaCost: '{1}{G}', cmc: 2, colors: ['G'], identity: ['G'], power: '*', toughness: '1+*', keywords: [], formats: ['modern'], rarity: 'rare' }
const helix = { name: 'Lightning Helix', number: '1', set: 'rav', setName: 'Ravnica', type: 'Instant', text: 'Deals 3 damage…', manaCost: '{R}{W}', cmc: 2, colors: ['R', 'W'], identity: ['R', 'W'], power: null, toughness: null, keywords: [], formats: ['modern'], rarity: 'uncommon' }
const vanilla = { ...tarmo, name: 'Grizzly Bears', text: '', power: '2', toughness: '2', manaCost: '{1}{G}' }
const run = (patch) => [bolt, tarmo, helix, vanilla].filter((c) => matchesFilter(c, { ...EMPTY_FILTER, ...patch })).map((c) => c.name)

assert.deepEqual(run({}).length, 4)
assert.deepEqual(run({ name: 'lightning' }), ['Lightning Bolt', 'Lightning Helix'])
assert.deepEqual(run({ costMust: ['W'] }), ['Lightning Helix'])
assert.deepEqual(run({ costMay: ['R'] }), ['Lightning Bolt'])
assert.deepEqual(run({ costExact: '1g' }), ['Tarmogoyf', 'Grizzly Bears'])
assert.deepEqual(run({ colors: ['R', 'W'], colorMode: 'all' }), ['Lightning Helix'])
assert.deepEqual(run({ colors: ['R'], colorMode: 'only' }), ['Lightning Bolt'])
assert.deepEqual(run({ types: ['creature'] }), ['Tarmogoyf', 'Grizzly Bears'])
assert.deepEqual(run({ mv: { eq: '', min: '2', max: '' }, parity: 'even' }), ['Tarmogoyf', 'Lightning Helix', 'Grizzly Bears'])
assert.deepEqual(run({ power: { eq: '2', min: '', max: '' } }), ['Tarmogoyf', 'Grizzly Bears'])
assert.deepEqual(run({ power: { eq: '2', min: '', max: '' }, powerStar: false }), ['Grizzly Bears'])
assert.deepEqual(run({ noText: true }), ['Grizzly Bears'])
assert.deepEqual(run({ formats: ['legacy'] }), ['Lightning Bolt'])
assert.deepEqual(run({ rarities: ['rare', 'uncommon'] }), ['Tarmogoyf', 'Lightning Helix', 'Grizzly Bears'])
console.log('filtre Collection : OK')
