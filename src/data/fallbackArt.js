// Illustrations de cartes (CDN Scryfall) pour les articles dont l'image est absente ou ne charge pas.
const ARTS = [
  "4/9/490eb213-9ae2-4b45-abec-6f1dfc83792a.jpg?1783907363",
  "5/7/57b852b6-4388-4a41-a5c0-bba37a5c1451.jpg?1783933150",
  "7/1/71911392-42b0-4b6d-baf7-918a4bd3b924.jpg?1783908188",
  "9/9/99cd996f-be74-4dbb-9460-6d650cedfca6.jpg?1783906043",
  "4/7/47a6234f-309f-4e03-9263-66da48b57153.jpg?1783926885",
  "2/5/259bed47-1950-43ae-8efd-3009537529a8.jpg?1783902932",
  "5/6/560debcd-feb4-4534-991e-a7aa1cca2409.jpg?1783911309",
  "3/e/3e7da55c-7f05-46b2-aa3c-17f8d5df46bb.jpg?1783926802",
  "5/d/5d09cc57-2275-4b6b-aaf6-a6d781cd9365.jpg?1783918471",
  "1/2/120be808-ff3b-4fca-96a1-4db6b9825856.jpg?1783905977",
  "c/6/c68e8342-78d2-4826-a287-64c371b97d19.jpg?1783932962",
  "b/1/b1eede29-17a4-437f-a5c2-e24cccbc6a33.jpg?1783927818"
]

// Toujours la même illustration pour un même article (somme des caractères de son identifiant).
export function fallbackArt(seed = '') {
  let sum = 0
  for (const ch of String(seed)) sum += ch.charCodeAt(0)
  return `https://cards.scryfall.io/art_crop/front/${ARTS[sum % ARTS.length]}`
}
