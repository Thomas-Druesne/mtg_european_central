// Formats couverts par MTGTop8 (source du metagame), en 4 familles : compétitifs, old-school, singleton et Arena. Descriptions en fr/en, repli sur l'anglais.
// `slug` : page /metagame/<slug> et fichier public/data/metagame/<slug>.json. `top8` : code format MTGTop8.
// `art` : illustration (art_crop) de la carte emblématique, servie par le CDN Scryfall.
const sources = [
  {
    key: 'classic',
    formats: [
      {
        name: 'Standard',
        slug: 'standard',
        top8: 'ST',
        card: 'Sunderflock',
        art: 'https://cards.scryfall.io/art_crop/front/e/5/e5b6221e-cb22-45e4-bb98-2b960afc614c.jpg?1783904481',
        desc: {
          fr: 'Les extensions les plus récentes, le format qui tourne avec les sorties.',
          en: 'The most recent sets, the rotating format that follows each release.',
        },
      },
      {
        name: 'Pioneer',
        slug: 'pioneer',
        top8: 'PI',
        card: 'Sheoldred, the Apocalypse',
        art: 'https://cards.scryfall.io/art_crop/front/d/6/d67be074-cdd4-41d9-ac89-0a0456c4e4b2.jpg?1783921327',
        desc: {
          fr: 'Toutes les extensions depuis Retour sur Ravnica, sans rotation.',
          en: 'Every set since Return to Ravnica, non-rotating.',
        },
      },
      {
        name: 'Modern',
        slug: 'modern',
        top8: 'MO',
        card: 'Ocelot Pride',
        art: 'https://cards.scryfall.io/art_crop/front/8/9/89cf6f57-230f-497e-a14e-ad1e8737fd42.jpg?1783911298',
        desc: {
          fr: 'Les extensions depuis la 8e Édition : rapide, varié et très joué en Europe.',
          en: 'Sets since Eighth Edition: fast, diverse and hugely played in Europe.',
        },
      },
      {
        name: 'Legacy',
        slug: 'legacy',
        top8: 'LE',
        card: 'Force of Will',
        art: 'https://cards.scryfall.io/art_crop/front/8/9/89f612d6-7c59-4a7b-a87d-45f789e88ba5.jpg?1789015964',
        desc: {
          fr: 'Presque toute l’histoire de Magic, avec une liste de bannissements.',
          en: 'Almost all of Magic’s history, governed by a banned list.',
        },
      },
      {
        name: 'Vintage',
        slug: 'vintage',
        top8: 'VI',
        card: 'Black Lotus',
        art: 'https://cards.scryfall.io/art_crop/front/b/d/bd8fa327-dd41-4737-8f19-2cf5eb1f7cdd.jpg?1783939332',
        desc: {
          fr: 'Toutes les cartes, avec une liste de restrictions : le Power 9 est permis.',
          en: 'Every card, governed by a restricted list: the Power 9 is allowed.',
        },
      },
      {
        name: 'Pauper',
        slug: 'pauper',
        top8: 'PAU',
        card: 'Lightning Bolt',
        art: 'https://cards.scryfall.io/art_crop/front/7/6/7673784e-db4b-43a1-8d55-1bb9fc1e284f.jpg?1783903008',
        desc: {
          fr: 'Uniquement des cartes communes, accessible et ultra compétitif.',
          en: 'Commons only: affordable and highly competitive.',
        },
      },
      {
        name: 'Duel Commander',
        slug: 'duel-commander',
        top8: 'EDH',
        card: 'Cloud, Midgar Mercenary',
        art: 'https://cards.scryfall.io/art_crop/front/2/c/2cf7e8a3-fad7-413d-b17c-7519a9cf5fb5.jpg?1783906652',
        desc: {
          fr: 'Le Commander en 1 contre 1 à 20 points de vie, né et très joué en France.',
          en: '1v1 Commander at 20 life, born and hugely played in France.',
        },
      },
      {
        name: 'Commander (cEDH)',
        slug: 'cedh',
        top8: 'cEDH',
        card: 'Sol Ring',
        art: 'https://cards.scryfall.io/art_crop/front/8/e/8ee443cc-e17a-493b-9c93-1f9e141a30e4.jpg?1789644446',
        desc: {
          fr: 'Le Commander multijoueur dans sa version la plus compétitive.',
          en: 'Multiplayer Commander at its most competitive.',
        },
      },
      {
        name: 'Premodern',
        slug: 'premodern',
        top8: 'PREM',
        card: 'Psychatog',
        art: 'https://cards.scryfall.io/art_crop/front/f/6/f60911a4-2eb6-4f20-a1c1-2fc5a29c35b5.jpg?1783939239',
        desc: {
          fr: 'Les extensions de la 4e Édition à Fléau, avec les cartes d’époque.',
          en: 'Sets from Fourth Edition to Scourge, with classic old-frame cards.',
        },
      },
      {
        name: 'Peasant',
        slug: 'peasant',
        top8: 'PEA',
        card: 'Rancor',
        art: 'https://cards.scryfall.io/art_crop/front/8/6/86d6b411-4a31-4bfc-8dd6-e19f553bb29b.jpg?1783921864',
        desc: {
          fr: 'Communes et 5 unco maximum par deck : le grand frère du Pauper.',
          en: 'Commons plus up to 5 uncommons per deck: Pauper’s big brother.',
        },
      },
    ],
  },
  {
    key: 'arena',
    // Pas de `top8` : MTGTop8 ne suit pas Arena. `goldfish` : instantané du metagame MTGGoldfish (peu de decks).
    formats: [
      {
        name: 'Alchemy',
        slug: 'alchemy',
        goldfish: 'alchemy',
        card: 'Oracle of the Alpha',
        art: 'https://cards.scryfall.io/art_crop/front/f/5/f51d8822-1d4d-417c-a281-8b011b978de2.jpg?1786106273',
        desc: {
          fr: 'Le Standard numérique d’Arena, avec des cartes rééquilibrées et exclusives.',
          en: 'Arena’s digital Standard, with rebalanced and digital-only cards.',
        },
      },
      {
        name: 'Historic',
        slug: 'historic',
        goldfish: 'historic',
        card: 'Nicol Bolas, Dragon-God',
        art: 'https://cards.scryfall.io/art_crop/front/c/5/c5408607-af8f-48fe-bc40-32828d1976de.jpg?1783913282',
        desc: {
          fr: 'Toutes les cartes d’Arena sans rotation, Alchemy compris.',
          en: 'Every Arena card, non-rotating, Alchemy included.',
        },
      },
      {
        name: 'Timeless',
        slug: 'timeless',
        goldfish: 'timeless',
        card: 'Ragavan, Nimble Pilferer',
        art: 'https://cards.scryfall.io/art_crop/front/a/9/a9738cda-adb1-47fb-9f4c-ecd930228c4d.jpg?1783926839',
        desc: {
          fr: 'Le format le plus puissant d’Arena, avec une liste de restrictions.',
          en: 'Arena’s most powerful format, governed by a restricted list.',
        },
      },
      {
        name: 'Brawl',
        slug: 'brawl',
        goldfish: 'brawl',
        card: 'Esika, God of the Tree',
        art: 'https://cards.scryfall.io/art_crop/front/f/6/f6cd7465-9dd0-473c-ac5e-dd9e2f22f5f6.jpg?1783928221',
        desc: {
          fr: 'Le Commander d’Arena, avec les cartes du Standard.',
          en: 'Arena’s Commander, using Standard-legal cards.',
        },
      },
    ],
  },
]

// Les formats « classiques » de la source sont répartis en trois parties ; Arena reste à part.
const OLD_SCHOOL = ['legacy', 'vintage', 'premodern']
const SINGLETON = ['duel-commander', 'cedh']
const [classic, arena] = sources
export const metagameGroups = [
  { key: 'classic', formats: classic.formats.filter((f) => ![...OLD_SCHOOL, ...SINGLETON].includes(f.slug)) },
  { key: 'oldschool', formats: OLD_SCHOOL.map((slug) => classic.formats.find((f) => f.slug === slug)) },
  { key: 'singleton', formats: SINGLETON.map((slug) => classic.formats.find((f) => f.slug === slug)) },
  arena,
]

export const metagameFormats = metagameGroups.flatMap((g) => g.formats)
