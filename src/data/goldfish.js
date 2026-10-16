// Logique du simulateur de partie (page Goldfishing) : fonctions pures sur un objet « partie », sans React ni réseau.
// partie = { life, turn, mulligans, z, counters, library, hand, battlefield, graveyard, exile, command } ;
// carte  = { uid, name, image, cmc, tapped, faceDown, marks, x, y, z, token? } (x et y : fractions du champ de bataille).

export const ZONES = ['library', 'hand', 'battlefield', 'graveyard', 'exile', 'command']
export const START_LIFE = 20
export const HAND_SIZE = 7

// Mélange de Fisher-Yates ; `rnd` en paramètre pour rester testable.
export function shuffle(list, rnd = Math.random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const fresh = (c) => ({ tapped: false, faceDown: false, marks: 0, ...c })
export const makeCard = (c) => fresh({ uid: crypto.randomUUID(), name: c.name, image: c.image || null, cmc: c.cmc || 0, id: c.id })

/** Jeton ou carte personnalisée (disparaît en quittant le champ de bataille). */
export const makeToken = (t) => fresh({ uid: crypto.randomUUID(), token: true, name: t.name, image: t.image || null, power: t.power ?? null, toughness: t.toughness ?? null, cmc: 0 })

// Position d'une nouvelle carte : prochaine case libre d'une grille de 9 colonnes.
const slot = (n) => ({ x: 0.02 + (n % 9) * 0.105, y: 0.05 + Math.floor(n / 9) * 0.3 })

/** Nouvelle partie : `list` = decklist chargée ({ main: [{ qty, name, image, cmc }] }), le commandant démarre en zone de commandement. */
export function newGame(list, commander = '', rnd = Math.random) {
  const cards = list.main.flatMap((c) => Array.from({ length: c.qty }, () => makeCard(c)))
  const cmd = commander ? cards.find((c) => c.name === commander) : null
  const game = {
    life: START_LIFE,
    turn: 1,
    mulligans: 0,
    z: 1,
    counters: {},
    library: shuffle(cards.filter((c) => c !== cmd), rnd),
    hand: [],
    battlefield: [],
    graveyard: [],
    exile: [],
    command: cmd ? [cmd] : [],
  }
  return draw(game, HAND_SIZE)
}

/** Pioche n cartes (moins s'il n'en reste pas assez). */
export function draw(game, n = 1) {
  const k = Math.min(n, game.library.length)
  return { ...game, library: game.library.slice(k), hand: [...game.hand, ...game.library.slice(0, k)] }
}

export function find(game, uid) {
  for (const zone of ZONES) {
    const card = game[zone].find((c) => c.uid === uid)
    if (card) return { zone, card }
  }
  return null
}

/**
 * Déplace une carte vers une zone. `to` : une zone, ou « library-top » / « library-bottom ».
 * En quittant le champ de bataille, ses marques sont effacées ; un jeton disparaît.
 */
export function move(game, uid, to) {
  const hit = find(game, uid)
  if (!hit) return game
  const dest = to.startsWith('library') ? 'library' : to
  const next = { ...game, [hit.zone]: game[hit.zone].filter((c) => c.uid !== uid) }
  if (hit.card.token && dest !== 'battlefield') return next
  let card = { ...hit.card, tapped: false, faceDown: false, marks: 0 }
  if (dest === 'battlefield') {
    const n = next.battlefield.length
    card = hit.zone === 'battlefield' ? hit.card : { ...card, ...slot(n), z: next.z }
    next.z += 1
  }
  next[dest] = to === 'library-top' ? [card, ...next.library] : [...next[dest], card]
  return next
}

export const update = (game, uid, change) => {
  const hit = find(game, uid)
  if (!hit) return game
  return { ...game, [hit.zone]: game[hit.zone].map((c) => (c.uid === uid ? { ...c, ...(typeof change === 'function' ? change(c) : change) } : c)) }
}

export const addToBattlefield = (game, card) => {
  const n = game.battlefield.length
  return { ...game, z: game.z + 1, battlefield: [...game.battlefield, { ...card, ...slot(n), z: game.z }] }
}

/** Copie d'une carte du champ de bataille (jeton : disparaît en la quittant). */
export function clone(game, uid) {
  const hit = find(game, uid)
  if (!hit || hit.zone !== 'battlefield') return game
  return addToBattlefield(game, { ...hit.card, uid: crypto.randomUUID(), token: true, tapped: false, marks: 0 })
}

export const untapAll = (game) => ({ ...game, battlefield: game.battlefield.map((c) => ({ ...c, tapped: false })) })

/** Tour suivant : dégage les permanents, pioche une carte, tour + 1. */
export const nextTurn = (game) => draw({ ...untapAll(game), turn: game.turn + 1 }, 1)

/** Mulligan : la main retourne dans la bibliothèque, mélange, nouvelle main de 7 (les cartes à remettre dessous : voir `mulligans`). */
export function mulligan(game, rnd = Math.random) {
  const library = shuffle([...game.library, ...game.hand], rnd)
  return draw({ ...game, library, hand: [], mulligans: game.mulligans + 1 }, HAND_SIZE)
}

export const shuffleLibrary = (game, rnd = Math.random) => ({ ...game, library: shuffle(game.library, rnd) })

/** Toutes les cartes d'une zone retournent dans la bibliothèque, qui est mélangée. */
export function returnZone(game, zone, rnd = Math.random) {
  const back = game[zone].filter((c) => !c.token).map((c) => ({ ...c, tapped: false, faceDown: false, marks: 0 }))
  return { ...game, [zone]: [], library: shuffle([...game.library, ...back], rnd) }
}

export const sortHand = (game, dir) => ({
  ...game,
  hand: [...game.hand].sort((a, b) => dir * (a.cmc - b.cmc || a.name.localeCompare(b.name))),
})

/** Range le champ de bataille : jetons et permanents en rangées, terrains et créatures non distingués. */
export const arrange = (game) => ({ ...game, battlefield: game.battlefield.map((c, i) => ({ ...c, ...slot(i) })) })

export const clearTokens = (game) => ({ ...game, battlefield: game.battlefield.filter((c) => !c.token) })
