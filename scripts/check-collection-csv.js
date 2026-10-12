// Vérification de l'export / import CSV de la collection : node scripts/check-collection-csv.js
import assert from 'node:assert/strict'
import { csvEntries, parseCsv, toCsv } from '../src/data/collectionCsv.js'

assert.deepEqual(parseCsv('a,"b,c","d""e"\n1,2,3'), [['a', 'b,c', 'd"e'], ['1', '2', '3']])
assert.deepEqual(parseCsv('a;b\r\n1;2'), [['a', 'b'], ['1', '2']])

const csv = toCsv([{ qty: 3, name: 'Lightning Bolt', set: 'fdc', number: '163', condition: 'LP', finish: 'foil', paid: 1.5, folder: 'f1', notes: 'a, "b"' }], (id) => (id === 'f1' ? 'Rouge' : ''))
const [e] = csvEntries(csv)
assert.equal(e.qty, 3)
assert.equal(e.name, 'Lightning Bolt')
assert.equal(e.set, 'fdc')
assert.equal(e.number, '163')
assert.equal(e.condition, 'LP')
assert.equal(e.finish, 'foil')
assert.equal(e.paid, 1.5)
assert.equal(e.folder, 'Rouge')
assert.equal(e.notes, 'a, "b"')
assert.deepEqual(csvEntries('Foo,Bar\n1,2'), [])
console.log('csv collection : OK')
