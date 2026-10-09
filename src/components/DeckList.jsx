import { useState } from 'react'
import CardModal from './CardModal'
import { TYPES, countCards } from '../data/decklist'
import { useLanguage } from '../i18n/LanguageContext'
import './CardModal.css'
import './DeckModal.css'

/**
 * Decklist rangée par type (puis la réserve), en liste (aperçu au survol) ou en visuel (images des cartes).
 * Clic sur une carte : fenêtre de carte, parcourable dans l'ordre d'affichage.
 */
export default function DeckList({ list, view = 'list' }) {
  const { t } = useLanguage()
  const [preview, setPreview] = useState(null)
  const [open, setOpen] = useState(null)

  const groups = [...TYPES, 'other'].map((type) => ({ type, title: t.deck.types[type], cards: list.main.filter((c) => c.type === type) }))
  if (list.side.length) groups.push({ type: 'side', title: t.deck.sideboard, cards: list.side })
  const shown = groups.filter((g) => g.cards.length)
  const browse = shown.flatMap((g) => g.cards)
  const openCard = (c) => {
    setPreview(null)
    setOpen(browse.indexOf(c))
  }

  // Aperçu au survol, placé à droite du curseur (à gauche s'il n'y a pas la place).
  const show = (c) => (e) => c.image && setPreview({ src: c.image, x: e.clientX, y: e.clientY })
  const listItem = (c) => (
    <li key={c.name}>
      <button type="button" className="deck-card" onMouseEnter={show(c)} onMouseMove={show(c)} onMouseLeave={() => setPreview(null)} onClick={() => openCard(c)}>
        <strong>{c.qty}</strong> {c.name}
      </button>
    </li>
  )
  const visualItem = (c) => (
    <li key={c.name}>
      <button type="button" className="deck-visual__card" onClick={() => openCard(c)} title={c.name}>
        {c.image ? <img src={c.image} alt={c.name} loading="lazy" /> : <span className="deck-visual__missing">{c.name}</span>}
        {c.qty > 1 && <span className="deck-visual__qty">×{c.qty}</span>}
      </button>
    </li>
  )

  return (
    <>
      <div className={view === 'visual' ? 'deck-visual' : 'deck-modal__columns'}>
        {shown.map((g) => (
          <section key={g.type} className={`deck-group${g.type === 'side' ? ' deck-group--side' : ''}`}>
            <h3>
              {g.title} <span>{countCards(g.cards)}</span>
            </h3>
            <ul>{g.cards.map(view === 'visual' ? visualItem : listItem)}</ul>
          </section>
        ))}
      </div>

      {preview && (
        <img
          src={preview.src}
          alt=""
          className="deck-preview"
          style={{
            left: preview.x + 260 > window.innerWidth ? preview.x - 240 : preview.x + 20,
            top: Math.min(preview.y - 40, window.innerHeight - 350),
          }}
        />
      )}
      {open !== null && <CardModal cards={browse} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
