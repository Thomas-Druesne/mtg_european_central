// Vérification des créneaux de mise à jour (heure de Paris) : node scripts/check-schedule.js
import assert from 'node:assert/strict'
import { SCHEDULE, lastHour, lastSlot, nextHour, nextSlot } from './feeds.js'
const iso = (d) => d.toISOString()

// Quotidien 6 h : été (UTC+2) puis hiver (UTC+1)
assert.equal(iso(lastSlot(SCHEDULE.metagame, new Date('2026-10-12T03:59:00Z'))), '2026-10-11T04:00:00.000Z')
assert.equal(iso(lastSlot(SCHEDULE.metagame, new Date('2026-10-12T04:00:00Z'))), '2026-10-12T04:00:00.000Z')
assert.equal(iso(lastSlot(SCHEDULE.metagame, new Date('2026-12-01T05:30:00Z'))), '2026-12-01T05:00:00.000Z')
assert.equal(iso(nextSlot(SCHEDULE.metagame, new Date('2026-10-12T10:00:00Z'))), '2026-10-13T04:00:00.000Z')
// Changement d'heure (dimanche 25 octobre 2026) : le lendemain 6 h est à 5 h UTC
assert.equal(iso(nextSlot(SCHEDULE.metagame, new Date('2026-10-24T10:00:00Z'))), '2026-10-25T05:00:00.000Z')

// Hebdomadaire : lundi 17 h 05 (15 h 05 UTC en été)
assert.equal(iso(lastSlot(SCHEDULE.bans, new Date('2026-10-13T10:00:00Z'))), '2026-10-12T15:05:00.000Z')
assert.equal(iso(lastSlot(SCHEDULE.bans, new Date('2026-10-12T15:04:00Z'))), '2026-10-05T15:05:00.000Z')
assert.equal(iso(nextSlot(SCHEDULE.bans, new Date('2026-10-13T10:00:00Z'))), '2026-10-19T15:05:00.000Z')

// Toutes les heures
assert.equal(iso(lastHour(new Date('2026-10-12T09:41:12Z'))), '2026-10-12T09:00:00.000Z')
assert.equal(iso(nextHour(new Date('2026-10-12T09:41:12Z'))), '2026-10-12T10:00:00.000Z')
console.log('calendrier de mises à jour : OK')
