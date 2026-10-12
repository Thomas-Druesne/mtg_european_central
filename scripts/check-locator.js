// Vérification du lien vers le localisateur : node scripts/check-locator.js
import assert from 'node:assert/strict'
import { cityFromAddress, locatorUrl, roundCoord } from '../src/data/locator.js'

assert.equal(locatorUrl('Lyon, France'), 'https://locator.wizards.com/search?searchType=stores&query=Lyon%2C%20France&page=1')
assert.equal(locatorUrl('  75011 Paris '), 'https://locator.wizards.com/search?searchType=stores&query=75011%20Paris&page=1')
// Un nom avec & ou ? ne doit pas casser l'adresse
assert.ok(!locatorUrl('A&B?').includes('A&B'))

assert.equal(cityFromAddress({ city: 'Lyon', country: 'France' }), 'Lyon, France')
assert.equal(cityFromAddress({ village: 'Saint-Paul', country: 'France' }), 'Saint-Paul, France')
assert.equal(cityFromAddress({ county: 'Cork', country: 'Ireland' }), 'Cork, Ireland')
assert.equal(cityFromAddress({ country: 'France' }), null)
assert.equal(cityFromAddress(), null)

assert.equal(roundCoord(45.76421), 45.76)
assert.equal(roundCoord(-4.8357), -4.84)
console.log('localisateur : OK')
