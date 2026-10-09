// Grosses news de la semaine pour le carrousel de l'accueil, choisies parmi les articles déjà récupérés
// (public/data/articles.json, mis à jour chaque jour). Lancé chaque lundi par rss-scheduler.js.
// Sortie : public/data/headlines.json = { updatedAt, headlines: [article…] } (5 au plus).
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const DATA = (file) => fileURLToPath(new URL(`../public/data/${file}`, import.meta.url))
const MAX = 5
const WINDOW_DAYS = 7

// Annonces qui font l'actu : nouveaux sets, bans, gros événements, changements de produits ou de règles.
const BIG = /\b(announc\w*|reveal\w*|first look|banned|unbanned|banned and restricted|b&r|pro tour|world championship|secret lair|universes beyond|spoiler season|debut\w*|new set|update on|updating|changes? to|errata|magiccon|decklists|launch\w*|release notes)\b/i
// Contenus réguliers ou pratiques, pas des news.
const ROUTINE = /(arena announcements|terms and conditions|ranked season|fundraising|budget|tier list|\bguide\b|how to|deck tech|\branked\b|\btop \d+|\bbest\b|\bdaily\b|\bweekly\b|\bplay-ins?\b)/i

// ponytail: score par mots-clés sur le titre anglais ; un classement plus fin demanderait de lire les articles.
export function score(a) {
  const title = a.title?.original || a.title?.en || ''
  const announcement = a.category?.original === 'Announcements'
  const big = BIG.test(title)
  // Ni annonce ni mot-clé de grosse news (blog, chronique…) : écarté, même chez Wizards.
  if (ROUTINE.test(title) || !(announcement || big)) return -1
  return (a.source === 'Wizards of the Coast' ? 3 : 0) + (announcement ? 2 : 0) + (big ? 2 : 0) + (a.image ? 1 : 0)
}

export function pickHeadlines(articles, now = new Date()) {
  const since = now - WINDOW_DAYS * 24 * 3600 * 1000
  return articles
    .filter((a) => new Date(a.date) >= since && score(a) >= 3)
    .sort((a, b) => score(b) - score(a) || b.date.localeCompare(a.date))
    .slice(0, MAX)
}

export async function fetchHeadlines() {
  const { articles } = JSON.parse(await readFile(DATA('articles.json'), 'utf8'))
  const headlines = pickHeadlines(articles)
  // Semaine sans grosse news : on garde celles de la semaine passée plutôt qu'un carrousel vide.
  if (!headlines.length) return console.warn('[headlines] aucune grosse news cette semaine, carrousel inchangé')
  await writeFile(DATA('headlines.json'), JSON.stringify({ updatedAt: new Date().toISOString(), headlines }))
  console.log(`[headlines] ${headlines.length} news : ${headlines.map((h) => h.title.original).join(' | ')}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await fetchHeadlines()
