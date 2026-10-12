// Vérification des statistiques de deck : node scripts/check-deck-stats.js
import assert from 'node:assert/strict'
import { deckStats, landOdds, pipsOf } from '../src/data/deckStats.js'

assert.deepEqual(pipsOf('{1}{U}{U}'), ['U', 'U'])
assert.deepEqual(pipsOf('{2/W}{W/U}{B/P}{X}'), ['W', 'W', 'U', 'B'])
assert.deepEqual(pipsOf('{C}{C}'), ['C', 'C'])

// Probabilités : somme à 1, et 60 cartes dont 24 terrains → P(0 terrain en 7 cartes) = C(36,7)/C(60,7) = 8 347 680 / 386 206 920 ≈ 0,0216
const odds = landOdds(60, 24)
assert.ok(Math.abs(odds.reduce((a, b) => a + b) - 1) < 1e-9)
assert.ok(Math.abs(odds[0] - 8347680 / 386206920) < 1e-9)

const card = (name, qty, type, cmc, manaCost = '', extra = {}) => ({ name, qty, type, cmc, manaCost, ...extra })
const stats = deckStats([
  card('Lightning Bolt', 4, 'instant', 1, '{R}', { rarity: 'common', eur: 1 }),
  card('Ragavan', 4, 'creature', 1, '{R}', { rarity: 'mythic', eur: 50 }),
  card('Murktide Regent', 2, 'creature', 7, '{5}{U}{U}', { rarity: 'mythic', eur: 20 }),
  card('Steam Vents', 4, 'land', 0, '', { produced: ['U', 'R'], eur: 10 }),
])
assert.equal(stats.total, 14)
assert.equal(stats.lands, 4)
assert.equal(stats.avgMv, (4 * 1 + 4 * 1 + 2 * 7) / 10) // terrains exclus
assert.deepEqual([stats.curve[1].permanents, stats.curve[1].spells, stats.curve[7].permanents], [4, 4, 2])
assert.deepEqual([stats.pips.R, stats.pips.U, stats.sources.U, stats.sources.R], [8, 4, 4, 4])
assert.equal(stats.price, 4 + 200 + 40 + 40)
assert.equal(stats.expensive[0].name, 'Ragavan')
console.log('stats de deck : OK')
