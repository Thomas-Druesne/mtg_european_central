// Formats proposés (menu des decks, fenêtre de carte), dans l'ordre alphabétique : [clé, nom].
// Les clés de SCRYFALL_FORMATS sont des clés de légalité Scryfall (vérifiables carte par carte) ; les autres formats
// (communautaires) n'ont pas de légalité fournie par Scryfall : ils sont proposés mais aucune carte n'y est jugée illégale.
export const FORMATS = [
  ['alchemy', 'Alchemy'], ['alpha40', 'Alpha 40'], ['archon', 'Archon'], ['ausighlander', 'Australian Highlander'],
  ['brawl', 'Brawl'], ['canlander', 'Canadian Highlander'], ['centurion', 'Centurion'], ['commander', 'Commander / EDH'],
  ['competitivebrawl', 'Competitive Brawl'], ['conquest', 'Conquest'], ['dandan', 'Dandan'], ['duel', 'Duel Commander'],
  ['eurohighlander', 'European Highlander'], ['gladiator', 'Gladiator'], ['highlandergauntlet', 'Highlander Gauntlet'],
  ['historic', 'Historic'], ['legacy', 'Legacy'], ['leviathan', 'Leviathan'], ['modern', 'Modern'],
  ['oathbreaker', 'Oathbreaker'], ['oldschool', 'Old School'], ['pauper', 'Pauper'], ['paupercommander', 'Pauper EDH'],
  ['pendragon', 'Pendragon'], ['penny', 'Penny Dreadful'], ['pioneer', 'Pioneer'], ['predh', 'PreDH'],
  ['premodern', 'Premodern'], ['primordial', 'Primordial'], ['rusduel', 'Russian Duel Commander'], ['standard', 'Standard'],
  ['standardbrawl', 'Standard Brawl'], ['timeless', 'Timeless'], ['tinyleaders', 'Tiny Leaders'], ['valuevintage', 'Value Vintage'],
  ['vintage', 'Vintage'],
]
export const SCRYFALL_FORMATS = new Set(['alchemy', 'brawl', 'commander', 'duel', 'gladiator', 'historic', 'legacy', 'modern', 'oathbreaker', 'oldschool', 'pauper', 'paupercommander', 'penny', 'pioneer', 'predh', 'premodern', 'standard', 'standardbrawl', 'timeless', 'vintage'])
// Statuts qui permettent de jouer la carte dans le format.
export const LEGAL = ['legal', 'restricted']
// Formats joués avec un commandant (et des brackets).
export const COMMANDER_FORMATS = ['commander', 'duel', 'brawl', 'standardbrawl', 'competitivebrawl', 'oathbreaker', 'paupercommander', 'predh', 'rusduel', 'tinyleaders']
// Carte légale dans le format ? `legalities` = légalités Scryfall. « Casual » (ou une donnée absente) n'impose rien.
export const isLegalIn = (legalities, format) => !legalities || legalities[format] === undefined || LEGAL.includes(legalities[format])
