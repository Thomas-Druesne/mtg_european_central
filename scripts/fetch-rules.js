import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Seul appel réseau des règles : 1 fois par semaine max, le résultat est embarqué dans le code (src/data).
const PAGE = 'https://magic.wizards.com/en/rules'
const OUTPUT = fileURLToPath(new URL('../src/data/comprehensive-rules.json', import.meta.url))
const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const headers = { 'User-Agent': 'MTG-European-Central/1.0' }

async function loadCurrent() {
  try {
    return JSON.parse(await readFile(OUTPUT, 'utf8'))
  } catch {
    return null
  }
}

export function parseRules(raw) {
  const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/).map((l) => l.replace(/[\u00a0\u2028\u2029]/g, ' ').trim())
  const effective = raw.match(/effective as of ([^.]+)\./)?.[1] || null

  // Le sommaire répète les titres : le corps commence à la 2e occurrence.
  const start = lines.indexOf('1. Game Concepts', lines.indexOf('Credits') + 1)
  const glossaryAt = lines.indexOf('Glossary', start)
  const creditsAt = lines.indexOf('Credits', glossaryAt)

  const sections = []
  let rule = null
  for (const line of lines.slice(start, glossaryAt)) {
    if (!line) continue
    let m
    if ((m = line.match(/^(\d)\. (.+)$/))) {
      sections.push({ id: m[1], title: m[2], chapters: [] })
    } else if ((m = line.match(/^(\d{3})\. (.+)$/))) {
      sections.at(-1).chapters.push({ id: m[1], title: m[2], rules: [] })
    } else if ((m = line.match(/^(\d{3}\.\d+[a-z]{0,2})\.? (.+)$/))) {
      rule = { id: m[1], text: m[2] }
      sections.at(-1).chapters.at(-1).rules.push(rule)
    } else if (rule && line.startsWith('Example:')) {
      ;(rule.examples ||= []).push(line.slice(8).trim())
    } else if (rule) {
      rule.text += ` ${line}`
    }
  }

  const glossary = []
  let entry = null
  for (const line of lines.slice(glossaryAt + 1, creditsAt)) {
    if (!line) entry = null
    else if (!entry) glossary.push((entry = { term: line, text: '' }))
    else entry.text = entry.text ? `${entry.text} ${line}` : line
  }

  return { effective, sections, glossary: glossary.filter((g) => g.text) }
}

export async function fetchRules({ force = false } = {}) {
  const current = await loadCurrent()
  if (!force && current && Date.now() - new Date(current.checkedAt) < WEEK_MS) return

  const html = await (await fetch(PAGE, { headers, signal: AbortSignal.timeout(15000) })).text()
  const url = html.match(/https:\/\/media\.wizards\.com\/[^"']+\.txt/)?.[0]?.replace(/ /g, '%20')
  if (!url) throw new Error('lien TXT des Comprehensive Rules introuvable')

  const checkedAt = new Date().toISOString()
  if (!force && current?.source === url) {
    await writeFile(OUTPUT, JSON.stringify({ ...current, checkedAt }))
    console.log('[rules] Règles déjà à jour')
    return
  }

  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
  const parsed = parseRules(await res.text())
  if (!parsed.sections.length) throw new Error('aucune règle trouvée dans le fichier')

  await writeFile(OUTPUT, JSON.stringify({ source: url, checkedAt, ...parsed }))
  const count = parsed.sections.flatMap((s) => s.chapters).reduce((n, c) => n + c.rules.length, 0)
  console.log(`[rules] ${count} règles et ${parsed.glossary.length} entrées de glossaire (${parsed.effective})`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fetchRules({ force: process.argv.includes('--force') }).catch((e) => {
    console.error('[rules]', e.message)
    process.exitCode = 1
  })
}
