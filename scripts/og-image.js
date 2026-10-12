// Image d'un article quand son flux n'en donne pas : balise <meta property="og:image"> de la page de l'article.
const OG = /<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i

export async function fetchOgImage(link) {
  try {
    const res = await fetch(link, { headers: { 'User-Agent': 'MTG-European-Central/1.0' }, signal: AbortSignal.timeout(8000) })
    if (!res.ok) return null
    const html = (await res.text()).slice(0, 200000) // les balises meta sont dans l'en-tête
    const m = html.match(OG)
    const url = m?.[1] || m?.[2]
    return url ? new URL(url.replace(/&amp;/g, '&'), link).href : null
  } catch {
    return null
  }
}

// Complète les articles sans image (4 pages à la fois). Un échec est mémorisé (noImage) pour ne pas réessayer à chaque passage.
export async function fillImages(articles) {
  const todo = articles.filter((a) => !a.image && !a.noImage)
  for (let i = 0; i < todo.length; i += 4) {
    await Promise.all(
      todo.slice(i, i + 4).map(async (a) => {
        const image = await fetchOgImage(a.link)
        if (image) a.image = image
        else a.noImage = true
      }),
    )
  }
  return todo.length
}
