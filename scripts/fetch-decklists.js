import { readFile, readdir, writeFile } from 'node:fs/promises'

// Decklists du top 8 des tournois affichés, dans un seul fichier : un hébergement statique (GitHub Pages) n'a pas
// le relais /mtgtop8. Seules les listes manquantes sont téléchargées. MTGTop8 demande 5 s entre deux pages (robots.txt).
const DATA = new URL('../public/data/', import.meta.url)
const OUT = new URL('decklists.json', DATA)
const DELAY_MS = 5000

const lists = JSON.parse(await readFile(OUT, 'utf8').catch(() => '{}'))
const wanted = []
for (const file of await readdir(new URL('tournaments/', DATA))) {
  const { standings } = JSON.parse(await readFile(new URL(`tournaments/${file}`, DATA), 'utf8'))
  wanted.push(...standings.filter((s) => parseInt(s.rank, 10) <= 8).map((s) => ({ id: s.deckId, place: parseInt(s.rank, 10) })))
}
const todo = [...new Set(wanted.sort((a, b) => a.place - b.place).map((w) => w.id))].filter((id) => !lists[id])
console.log(`${todo.length} decklists à télécharger`)
for (const [i, id] of todo.entries()) {
  try {
    const res = await fetch(`https://www.mtgtop8.com/mtgo?d=${id}`, { headers: { 'User-Agent': 'MTG-European-Central/1.0' }, signal: AbortSignal.timeout(20000) })
    const text = new TextDecoder('latin1').decode(await res.arrayBuffer()).replace(/\r/g, '').trim()
    if (res.ok && /^\d+ /.test(text)) lists[id] = text
    else console.warn(`${id} : HTTP ${res.status}, liste ignorée`)
  } catch (e) {
    console.warn(`${id} : ${e.message}`)
  }
  if (i % 10 === 9 || i === todo.length - 1) {
    await writeFile(OUT, JSON.stringify(lists))
    console.log(`${i + 1}/${todo.length}`)
  }
  await new Promise((r) => setTimeout(r, DELAY_MS))
}
