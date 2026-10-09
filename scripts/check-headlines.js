// Vérification du choix des grosses news : node scripts/check-headlines.js
import assert from 'node:assert/strict'
import { pickHeadlines } from './fetch-headlines.js'

const now = new Date('2026-10-12T07:00:00Z')
const art = (title, extra = {}) => ({ title: { original: title }, date: '2026-10-08T10:00:00Z', image: 'x.jpg', source: 'Draftsim', ...extra })
const wotc = { source: 'Wizards of the Coast', category: { original: 'Announcements' } }

const picked = pickHeadlines(
  [
    art('Updating Our Boosters in 2027', wotc),
    art('MTG Arena Announcements – October 5, 2026', wotc), // routine
    art('Secret Lair: Corn Maze Superdrop', wotc),
    art('Banned and Restricted Announcement', { ...wotc, date: '2026-09-01T10:00:00Z' }), // trop vieux
    art('All 20 Thopter Cards Ranked'), // pas une news
  art('Reality Fracture Vision Design Handoff, Part 3', { source: 'Wizards of the Coast', category: { original: 'Making Magic' } }), // chronique officielle
    art('Pro Tour Reality Fracture announced'), // gros événement d'une autre source : retenu, après les officielles
  ],
  now,
).map((a) => a.title.original)

assert.deepEqual(picked, ['Updating Our Boosters in 2027', 'Secret Lair: Corn Maze Superdrop', 'Pro Tour Reality Fracture announced'])
console.log('grosses news : OK')
