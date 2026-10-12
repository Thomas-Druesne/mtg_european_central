// Localisateur officiel de Wizards : on ne fait que construire un lien vers sa page de recherche (même format que son plan de site,
// locator.wizards.com/sitemap/en.xml). Aucune donnée du localisateur n'est lue, copiée ni affichée ici (conditions de Wizards, section 2.2).
export const locatorUrl = (query) => `https://locator.wizards.com/search?searchType=stores&query=${encodeURIComponent(query.trim())}&page=1`

// « Ville, Pays » à partir de l'adresse renvoyée par OpenStreetMap (Nominatim) ; null si aucune localité.
export const cityFromAddress = (a = {}) => {
  const place = a.city || a.town || a.village || a.municipality || a.county
  return place ? (a.country ? `${place}, ${a.country}` : place) : null
}

// Minimisation des données : la position est arrondie à ~1 km avant d'être envoyée au service, et n'est jamais enregistrée.
export const roundCoord = (v) => Math.round(v * 100) / 100

// Ville de l'utilisateur d'après sa position (OpenStreetMap Nominatim, appel direct du navigateur : le Referer du site l'identifie).
// ponytail: Nominatim limite à 1 requête/s, ce qui suffit pour un clic par visiteur ; au-delà de quelques milliers de visites par jour, prévoir un autre service.
export async function reverseCity({ latitude, longitude }) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&addressdetails=1&accept-language=en&lat=${roundCoord(latitude)}&lon=${roundCoord(longitude)}`,
  )
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return cityFromAddress((await res.json()).address)
}
