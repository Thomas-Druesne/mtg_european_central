import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import DeckList from './DeckList'
import { countCards, loadDeck } from '../data/decklist'
import { useLanguage } from '../i18n/LanguageContext'
import './CardModal.css'
import './DeckModal.css'

// Durée de l'animation de fermeture (CardModal.css) : la fenêtre n'est retirée qu'après.
const CLOSE_MS = 200

/** Decklist d'un deck classé : cartes rangées par type avec leur nombre, puis la réserve. */
export default function DeckModal({ deck, onClose, children }) {
  const { t } = useLanguage()
  const dialog = useRef(null)
  const [state, setState] = useState({ deck: null, error: false })

  useEffect(() => {
    dialog.current?.showModal()
    loadDeck(deck).then(
      (d) => setState({ deck: d, error: false }),
      () => setState({ deck: null, error: true }),
    )
  }, [deck])

  const close = () => dialog.current?.close()
  const list = state.deck

  return (
    // e.target === e.currentTarget : le « close » de la fenêtre de carte remonte (React) et ne doit pas fermer la decklist.
    <dialog ref={dialog} className="card-modal" onClose={(e) => e.target === e.currentTarget && setTimeout(onClose, CLOSE_MS)} onClick={(e) => e.target === dialog.current && close()}>
      <div className="card-modal__box deck-modal__box">
        <header className="card-modal__head">
          <div>
            <h2>{deck.title}</h2>
            <p>{deck.subtitle}</p>
          </div>
          <button className="card-modal__close" onClick={close} aria-label={t.cardModal.close}>
            <X size={20} />
          </button>
        </header>

        {state.error && (
          <p className="card-modal__status">
            {t.deck.error}
            {deck.url && (
              <>
                <br />
                <a href={deck.url} target="_blank" rel="noreferrer">
                  MTGTop8 ↗
                </a>
              </>
            )}
          </p>
        )}
        {!list && !state.error && <p className="card-modal__status">{t.deck.loading}</p>}

        {list && (
          <div className="deck-modal__body">
            <p className="deck-modal__total">
              {t.deck.main} · {t.deck.cards(countCards(list.main))}
              {list.side.length > 0 && ` — ${t.deck.sideboard} · ${t.deck.cards(countCards(list.side))}`}
            </p>
            <DeckList list={list} />
            {children}
          </div>
        )}
      </div>
    </dialog>
  )
}
