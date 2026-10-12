import { useState } from 'react'

/**
 * Symbole d'extension (SVG Scryfall). S'il ne charge pas (coupure du CDN, extension sans symbole comme certaines Secret Lair),
 * on réessaie une fois puis on affiche un symbole générique : il y a toujours un picto. Les SVG Scryfall sont noirs, comme le repli.
 */
export default function SetIcon({ src, className, loading }) {
  const [attempt, setAttempt] = useState(0)
  if (!src || attempt > 1) {
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <path fillRule="evenodd" d="M12 1.5 22.5 12 12 22.5 1.5 12 12 1.5Zm0 4.2L5.7 12 12 18.3 18.3 12 12 5.7Zm0 2.6 3.7 3.7-3.7 3.7-3.7-3.7L12 8.3Z" />
      </svg>
    )
  }
  return <img src={attempt ? `${src}${src.includes('?') ? '&' : '?'}retry=${attempt}` : src} alt="" className={className} loading={loading} onError={() => setAttempt(attempt + 1)} />
}
