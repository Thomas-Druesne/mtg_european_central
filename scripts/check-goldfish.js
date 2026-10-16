import assert from 'node:assert/strict'
import { addToBattlefield, clone, makeToken, move, mulligan, newGame, nextTurn, returnZone, shuffle, update } from '../src/data/goldfish.js'

// Vérifie la logique du simulateur de partie : node scripts/check-goldfish.js
const list = { main: [{ qty: 4, name: 'Island', cmc: 0 }, { qty: 30, name: 'Bolt', cmc: 1 }, { qty: 1, name: 'Cmdr', cmc: 3 }] }
const total = (g) => ['library', 'hand', 'battlefield', 'graveyard', 'exile', 'command'].reduce((n, z) => n + g[z].length, 0)

let g = newGame(list, 'Cmdr')
assert.equal(g.hand.length, 7)
assert.equal(g.command.length, 1)
assert.equal(total(g), 35)

// bibliothèque mélangée sans perte de carte
assert.deepEqual([...shuffle([1, 2, 3, 4, 5])].sort(), [1, 2, 3, 4, 5])

// jouer, engager, retirer : les marques disparaissent hors du champ de bataille
const uid = g.hand[0].uid
g = move(g, uid, 'battlefield')
assert.equal(g.battlefield.length, 1)
g = update(g, uid, { tapped: true, marks: 2 })
assert.equal(g.battlefield[0].tapped, true)
g = move(g, uid, 'graveyard')
assert.deepEqual([g.graveyard[0].tapped, g.graveyard[0].marks], [false, 0])

// dessus / dessous de la bibliothèque
const h = g.hand[0].uid
g = move(g, h, 'library-top')
assert.equal(g.library[0].uid, h)
g = move(g, h, 'library-bottom')
assert.equal(g.library.at(-1).uid, h)

// un jeton disparaît en quittant le champ de bataille ; un clone aussi
g = addToBattlefield(g, makeToken({ name: 'Treasure' }))
const token = g.battlefield.at(-1).uid
g = move(g, token, 'hand')
assert.equal(g.battlefield.some((c) => c.uid === token), false)
assert.equal(g.hand.some((c) => c.uid === token), false)
const real = g.hand[0].uid
g = move(g, real, 'battlefield')
g = clone(g, real)
assert.equal(g.battlefield.filter((c) => c.name === g.battlefield[0].name).length, 2)

// tour suivant : dégage, pioche, tour + 1
g = update(g, real, { tapped: true })
const before = g.hand.length
g = nextTurn(g)
assert.equal(g.turn, 2)
assert.equal(g.hand.length, before + 1)
assert.equal(g.battlefield.find((c) => c.uid === real).tapped, false)

// mulligan : nouvelle main de 7, aucune carte perdue
const n = total(g)
g = mulligan(g)
assert.equal(g.hand.length, 7)
assert.equal(g.mulligans, 1)
assert.equal(total(g), n)

// cimetière → bibliothèque
g = move(g, g.hand[0].uid, 'graveyard')
const lib = g.library.length, inYard = g.graveyard.length
g = returnZone(g, 'graveyard')
assert.equal(g.graveyard.length, 0)
assert.equal(g.library.length, lib + inYard)
console.log('goldfish : OK')
