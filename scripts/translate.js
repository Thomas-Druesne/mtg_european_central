import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

// Les 10 langues les plus parlées en Europe (menu des langues du site) : les titres d'articles sont traduits dans chacune.
export const TARGET_LANGS = ['ru', 'de', 'fr', 'en', 'it', 'es', 'pl', 'uk', 'ro', 'nl']

const CACHE_DIR = fileURLToPath(new URL('./.cache/', import.meta.url))
const CACHE_FILE = `${CACHE_DIR}translations.json`
const CONCURRENCY = 4

let cache = null

async function loadCache() {
  if (cache) return cache
  try {
    cache = JSON.parse(await readFile(CACHE_FILE, 'utf8'))
  } catch {
    cache = {}
  }
  return cache
}

export async function saveCache() {
  if (!cache) return
  await mkdir(CACHE_DIR, { recursive: true })
  await writeFile(CACHE_FILE, JSON.stringify(cache))
}

async function translateText(text, target) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${target}&dt=t&q=${encodeURIComponent(text)}`
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  return data[0].map((part) => part[0]).join('')
}

async function translateCached(text, target) {
  const store = await loadCache()
  const key = `${target}|${text}`
  if (store[key]) return store[key]
  try {
    const result = await translateText(text, target)
    store[key] = result
    return result
  } catch (e) {
    console.warn(`[traduction] ${target} échouée : ${e.message}`)
    return text
  }
}

export async function translateAll(text, langs = TARGET_LANGS) {
  const entries = await Promise.all(langs.map(async (l) => [l, await translateCached(text, l)]))
  return { original: text, ...Object.fromEntries(entries) }
}

export async function translateMany(texts, langs = TARGET_LANGS) {
  const unique = [...new Set(texts.filter(Boolean))]
  const results = new Map()
  for (let i = 0; i < unique.length; i += CONCURRENCY) {
    const chunk = unique.slice(i, i + CONCURRENCY)
    const done = await Promise.all(chunk.map((text) => translateAll(text, langs)))
    chunk.forEach((text, j) => results.set(text, done[j]))
  }
  await saveCache()
  return results
}
