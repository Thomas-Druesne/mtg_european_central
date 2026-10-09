import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Plus, Search, ShoppingCart, X } from 'lucide-react'
import { toggleOwned, useOwned } from '../data/collection'
import ManaSymbols from './ManaSymbols'
import { FORMATS, LEGAL } from '../data/formats'
import { useLanguage } from '../i18n/LanguageContext'
import './CardModal.css'

const cache = new Map()
// Durée de l'animation de fermeture (CardModal.css) : la fenêtre n'est retirée qu'après.
const CLOSE_MS = 200

// Données à jour (prix, légalités) chargées à l'ouverture depuis l'API Scryfall, par id ou par nom exact.
async function loadCard({ id, name }) {
  const key = id || name
  if (!cache.has(key)) {
    const url = id
      ? `https://api.scryfall.com/cards/${id}`
      : `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}`
    cache.set(key, fetch(url).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))))
  }
  return cache.get(key).catch((e) => {
    cache.delete(key)
    throw e
  })
}

const faceOf = (c) => c.card_faces?.[0] || c
const imageOf = (c, size) => c.image_uris?.[size] || c.card_faces?.[0]?.image_uris?.[size]

/**
 * Fenêtre de détail d'une carte Magic. `cards` : liste parcourable ({ id } ou { name }), `index` : carte ouverte.
 */
export default function CardModal({ cards, index, onChange, onClose }) {
  const { t, locale } = useLanguage()
  const owned = useOwned()
  const dialog = useRef(null)
  const zoomDialog = useRef(null)
  const [state, setState] = useState({ key: null, card: null, error: false })
  const ref = cards[index]
  const { id, name } = ref
  const key = id || name

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  useEffect(() => {
    let alive = true
    loadCard({ id, name })
      .then((card) => alive && setState({ key: id || name, card, error: false }))
      .catch(() => alive && setState({ key: id || name, card: null, error: true }))
    return () => {
      alive = false
    }
  }, [id, name])

  // Fermeture native (comme Échap) : déclenche l'animation de sortie, puis onClose via l'événement close.
  const close = () => dialog.current?.close()
  const go = (step) => onChange((index + step + cards.length) % cards.length)
  const onKey = (e) => {
    if (e.target.closest('.card-zoom')) return
    if (e.key === 'ArrowLeft') go(-1)
    if (e.key === 'ArrowRight') go(1)
  }

  // Tant que la carte demandée n'est pas arrivée, on affiche le chargement (pas l'ancienne carte).
  const current = state.key === key
  const card = current ? state.card : null
  const error = current && state.error
  const face = card && faceOf(card)
  const eur = (v) => (v ? Number(v).toLocaleString(locale, { style: 'currency', currency: 'EUR' }) : null)

  return (
    // e.target === e.currentTarget : React fait remonter le « close » de la vue agrandie, qui ne doit pas fermer la fenêtre.
    <dialog ref={dialog} className="card-modal" onClose={(e) => e.target === e.currentTarget && setTimeout(onClose, CLOSE_MS)} onKeyDown={onKey} onClick={(e) => e.target === dialog.current && close()}>
      <div className="card-modal__box">
        <header className="card-modal__head">
          <div>
            <h2>{card?.name || ref.name || '…'}</h2>
            {card && <p>{card.type_line}</p>}
          </div>
          <button className="card-modal__close" onClick={close} aria-label={t.cardModal.close}>
            <X size={20} />
          </button>
        </header>

        {error && <p className="card-modal__status">{t.cardModal.error}</p>}
        {!card && !error && <p className="card-modal__status">{t.cardModal.loading}</p>}

        {card && (
          <div className="card-modal__body">
            <div className="card-modal__visual">
              <img src={imageOf(card, 'normal')} alt={card.name} />
              <button className="card-modal__zoom" onClick={() => zoomDialog.current?.showModal()} aria-label={t.cardModal.zoom} title={t.cardModal.zoom}>
                <Search size={16} />
              </button>
            </div>

            <div className="card-modal__info">
              <ul className="card-modal__legal" aria-label={t.cardModal.legalities}>
                {FORMATS.map(([key, label]) => {
                  const status = card.legalities?.[key] || 'not_legal'
                  return (
                    <li key={key} className={LEGAL.includes(status) ? 'is-legal' : 'is-illegal'} title={t.cardModal.status[status]}>
                      {label}
                      {status === 'restricted' && ' (R)'}
                    </li>
                  )
                })}
              </ul>

              <p className="card-modal__set">
                {card.set_name} · {card.set.toUpperCase()} #{card.collector_number} · {t.cardModal.rarity[card.rarity] || card.rarity}
              </p>

              {(card.card_faces || [card]).map((f) => (
                <div key={f.name} className="card-modal__face">
                  {card.card_faces && <h3>{f.name}</h3>}
                  {f.mana_cost && (
                    <p className="card-modal__cost">
                      <ManaSymbols text={f.mana_cost} />
                    </p>
                  )}
                  {f.oracle_text?.split('\n').map((line, i) => (
                    <p key={i} className="card-modal__text">
                      <ManaSymbols text={line} />
                    </p>
                  ))}
                  {f.power && <p className="card-modal__pt">{f.power}/{f.toughness}</p>}
                  {f.loyalty && <p className="card-modal__pt">{t.cardModal.loyalty} {f.loyalty}</p>}
                </div>
              ))}

              {face.artist && (
                <p className="card-modal__artist">
                  {t.cardModal.artist} : {face.artist}
                </p>
              )}
            </div>

            <aside className="card-modal__price">
              <div className="price-box">
                <span className="price-box__label">{t.cardModal.price}</span>
                {card.prices?.eur ? <strong>{eur(card.prices.eur)}</strong> : <span className="price-box__none">{t.cardModal.noPrice}</span>}
                {/* Prix foil, seulement si la carte existe en foil (ou en foil gravé) */}
                {card.finishes?.some((f) => f !== 'nonfoil') && (
                  <div className="price-box__foil">
                    <span className="price-box__label">Foil</span>
                    {card.prices?.eur_foil || card.prices?.eur_etched ? (
                      <strong>{eur(card.prices.eur_foil || card.prices.eur_etched)}</strong>
                    ) : (
                      <span className="price-box__none">{t.cardModal.noPrice}</span>
                    )}
                  </div>
                )}
                <small>{t.cardModal.priceNote}</small>
                {card.purchase_uris?.cardmarket && (
                  <a href={card.purchase_uris.cardmarket} target="_blank" rel="noreferrer" className="price-box__buy">
                    <ShoppingCart size={16} /> {t.cardModal.buy}
                  </a>
                )}
              </div>
              {/* Collection : carte cochée = affichée dans la page Collection */}
              <button
                type="button"
                className={`card-modal__own ${owned[card.id] ? 'is-owned' : ''}`}
                onClick={() => toggleOwned(card)}
                aria-pressed={Boolean(owned[card.id])}
              >
                {owned[card.id] ? <Check size={16} /> : <Plus size={16} />}
                {owned[card.id] ? t.cardModal.owned : t.cardModal.addOwned}
              </button>
            </aside>
          </div>
        )}

        {cards.length > 1 && (
          <footer className="card-modal__foot">
            <button onClick={() => go(-1)} aria-label={t.cardModal.prev}>
              <ChevronLeft size={18} />
            </button>
            <span>
              {index + 1} / {cards.length}
            </span>
            <button onClick={() => go(1)} aria-label={t.cardModal.next}>
              <ChevronRight size={18} />
            </button>
          </footer>
        )}
      </div>

      {card && (
        <dialog ref={zoomDialog} className="card-zoom" onClick={() => zoomDialog.current?.close()}>
          <div className="card-zoom__box">
            <header>
              <h2>{card.name}</h2>
              <button onClick={() => zoomDialog.current?.close()} aria-label={t.cardModal.close}>
                <X size={20} />
              </button>
            </header>
            <img src={imageOf(card, 'large')} alt={card.name} />
          </div>
        </dialog>
      )}
    </dialog>
  )
}
