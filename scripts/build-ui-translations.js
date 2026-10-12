// Génère src/i18n/extra.js : traduction automatique (Google, comme pour les articles) des textes de l'interface
// vers les langues ajoutées au menu : node scripts/build-ui-translations.js [ru pl uk ro nl]
// Les textes qui sont des fonctions (pluriels, phrases à trous) restent ceux de l'anglais tant qu'ils ne sont pas traduits à la main.
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { translations } from '../src/i18n/translations.js'
import { translateMany } from './translate.js'

const EXTRA = process.argv.slice(2).length ? process.argv.slice(2) : ['ru', 'pl', 'uk', 'ro', 'nl']
const source = translations.en

const strings = new Set()
const collect = (v) => {
  if (typeof v === 'string') strings.add(v)
  else if (Array.isArray(v)) v.forEach(collect)
  else if (v && typeof v === 'object') Object.values(v).forEach(collect)
}
collect(source)
console.log(`[ui] ${strings.size} textes × ${EXTRA.length} langues`)
const done = await translateMany([...strings], EXTRA)

// Noms propres et sigles qu'une traduction automatique abîme : gardés tels quels.
const KEEP = /^(MTG|EDH|cEDH|Scryfall|Cardmarket|Commander|Brawl|Standard|Pioneer|Modern|Legacy|Vintage|Pauper|Foil|CSV|MTGMelee|GetPaird|Fanfinity|Moxfield|Archidekt)\b/

const ser = (v, lang, pad) => {
  if (typeof v === 'string') return JSON.stringify(KEEP.test(v) && v.length < 24 ? v : done.get(v)?.[lang] || v)
  if (typeof v === 'function') return v.toString()
  if (Array.isArray(v)) return `[${v.map((x) => ser(x, lang, pad)).join(', ')}]`
  const inner = `${pad}  `
  return `{\n${Object.entries(v)
    .map(([k, x]) => `${inner}${JSON.stringify(k)}: ${ser(x, lang, inner)}`)
    .join(',\n')}\n${pad}}`
}

const body = EXTRA.map((lang) => `  ${lang}: ${ser(source, lang, '  ')}`).join(',\n')
const file = `// Fichier généré par scripts/build-ui-translations.js (traduction automatique) : ne pas modifier à la main.\nexport default {\n${body},\n}\n`
await writeFile(fileURLToPath(new URL('../src/i18n/extra.js', import.meta.url)), file)
console.log('[ui] src/i18n/extra.js écrit')
