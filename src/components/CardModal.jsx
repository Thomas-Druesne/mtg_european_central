import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Folder, Heart, HeartOff, Layers, Minus, Plus, Search, ShoppingCart, X } from 'lucide-react'
import { addCopies, moveToFolder, qtyOf, removeCopies, setCopies, swapOwned, useCollFolders, useOwned } from '../data/collection'
import Dropdown from './Dropdown'
import ManaSymbols from './ManaSymbols'
import PrintingsModal from './PrintingsModal'
import { addWish, removeWish, useWishlist } from '../data/wishlist'
import { FORMATS, LEGAL, SCRYFALL_FORMATS } from '../data/formats'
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

// Petit menu sous le bouton de collection : combien d'exemplaires ajouter / retirer.
function HowMany({ ask, setAsk, max, onConfirm, folders }) {
  const { t } = useLanguage()
  const k = t.cardModal
  const remove = ask.mode === 'remove'
  const n = Math.min(max, Math.max(1, Number(ask.n) || 1))
  const set = (v) => setAsk({ ...ask, n: v === '' ? '' : Math.min(max, Math.max(1, Math.floor(Number(v)) || 1)) })
  const done = () => {
    onConfirm(n)
    setAsk(null)
  }
  return (
    <form
      className="how-many"
      onSubmit={(e) => {
        e.preventDefault()
        done()
      }}
      onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setAsk(null))}
    >
      <span>{remove ? k.howManyRemove : k.howMany}</span>
      <div className="how-many__stepper">
        <button type="button" onClick={() => set(n - 1)} disabled={n <= 1} aria-label={k.less}>
          <Minus size={15} />
        </button>
        <input type="number" min="1" max={max === Infinity ? undefined : max} value={ask.n} onChange={(e) => set(e.target.value)} onBlur={() => set(n)} onFocus={(e) => e.target.select()} autoFocus aria-label={k.howMany} />
        <button type="button" onClick={() => set(n + 1)} disabled={n >= max} aria-label={k.more}>
          <Plus size={15} />
        </button>
      </div>
      {folders.length > 0 && (
        <Dropdown
          className="how-many__folder"
          label={t.collectionTools.folder}
          value={ask.folder}
          onChange={(folder) => setAsk({ ...ask, folder })}
          options={[{ value: '', label: t.collectionTools.noFolder }, ...folders.map((f) => ({ value: f.id, label: f.name }))]}
        >
          <Folder size={15} /> {folders.find((f) => f.id === ask.folder)?.name || t.collectionTools.noFolder}
        </Dropdown>
      )}
      <button type="submit" className={remove ? 'is-remove' : 'is-add'}>
        {remove ? k.confirmRemove : k.confirmAdd}
      </button>
      {remove && max > 1 && (
        <button type="button" className="how-many__all" onClick={() => (onConfirm(max), setAsk(null))}>
          {k.removeAllN(max)}
        </button>
      )}
    </form>
  )
}

const faceOf = (c) => c.card_faces?.[0] || c
const imageOf = (c, size) => c.image_uris?.[size] || c.card_faces?.[0]?.image_uris?.[size]

/**
 * Fenêtre de détail d'une carte Magic. `cards` : liste parcourable ({ id } ou { name }), `index` : carte ouverte.
 */
export default function CardModal({ cards, index, onChange, onClose }) {
  const { t, locale } = useLanguage()
  const owned = useOwned()
  const wished = useWishlist()
  const folders = Object.values(useCollFolders()).sort((a, b) => a.name.localeCompare(b.name))
  const dialog = useRef(null)
  const zoomDialog = useRef(null)
  const [printingsOpen, setPrintingsOpen] = useState(false)
  const [ask, setAsk] = useState(null) // null | { mode: 'add' | 'remove', n, folder }
  const ownWrap = useRef(null)
  const wishWrap = useRef(null)
  const [state, setState] = useState({ key: null, card: null, error: false })
  const ref = cards[index]
  const { id, name } = ref
  const key = id || name

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  // Le petit menu « Combien ? » se ferme au clic en dehors de lui (et du bouton qui l'ouvre).
  useEffect(() => {
    if (!ask) return
    const away = (e) => !ownWrap.current?.contains(e.target) && !wishWrap.current?.contains(e.target) && setAsk(null)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [ask])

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
    if (e.target.closest('.card-zoom, .card-printings')) return
    if (e.key === 'ArrowLeft') go(-1)
    if (e.key === 'ArrowRight') go(1)
  }

  // Tant que la carte demandée n'est pas arrivée, on affiche le chargement (pas l'ancienne carte).
  const current = state.key === key
  const card = current ? state.card : null
  const error = current && state.error
  const face = card && faceOf(card)
  // Autre édition choisie : la fenêtre l'affiche à la place ; si la carte était possédée, la possession suit.
  const pickPrinting = (printing) => {
    if (owned[card.id]) swapOwned(card.id, printing)
    cache.set(printing.id, Promise.resolve(printing))
    setState({ key, card: printing, error: false })
    setPrintingsOpen(false)
  }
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
                  // Formats communautaires : Scryfall ne fournit pas leur légalité.
                  if (!SCRYFALL_FORMATS.has(key)) {
                    return (
                      <li key={key} className="is-unchecked" title={t.cardModal.unchecked}>
                        {label}
                      </li>
                    )
                  }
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
              {/* Collection : petit menu « Combien ? » avant d'ajouter ou de retirer des exemplaires */}
              <div className="own-wrap" ref={ownWrap}>
                <button
                  type="button"
                  className={`card-modal__own ${owned[card.id] ? 'is-remove' : 'is-add'}`}
                  onClick={() => {
                    const mode = owned[card.id] ? 'remove' : 'add'
                    // Un seul exemplaire possédé : rien à demander, on le retire directement.
                    if (mode === 'remove' && qtyOf(owned[card.id]) === 1) return removeCopies(card.id, 1)
                    setAsk(ask?.mode === mode ? null : { mode, n: 1, folder: '' })
                  }}
                  aria-expanded={Boolean(ask)}
                >
                  {owned[card.id] ? <Minus size={16} /> : <Plus size={16} />}
                  {owned[card.id] ? t.cardModal.removeOwned : t.cardModal.addOwned}
                </button>
                {ask && ask.mode !== 'wish' && <HowMany ask={ask} setAsk={setAsk} max={ask.mode === 'remove' ? qtyOf(owned[card.id]) : Infinity} onConfirm={(n) => (ask.mode === 'add' ? addCopies(card, n, ask.folder) : removeCopies(card.id, n))} folders={ask.mode === 'add' ? folders : []} />}
              </div>
              {/* Carte déjà possédée : choix du dossier où elle est rangée */}
              {owned[card.id] && folders.length > 0 && (
                <Dropdown
                  className="own-folder"
                  label={t.collectionTools.folder}
                  value={owned[card.id].folder || ''}
                  onChange={(folder) => moveToFolder([card.id], folder)}
                  options={[{ value: '', label: t.collectionTools.noFolder }, ...folders.map((f) => ({ value: f.id, label: f.name }))]}
                  up
                >
                  <Folder size={16} /> {folders.find((f) => f.id === owned[card.id].folder)?.name || t.collectionTools.noFolder}
                </Dropdown>
              )}
              {card.prints_search_uri && (
                <button type="button" className="card-modal__own" onClick={() => setPrintingsOpen(true)}>
                  <Layers size={16} /> {t.cardModal.switchVersion}
                </button>
              )}
              {/* Carte possédée : nombre d'exemplaires, modifiable avec − / + ou en tapant le nombre */}
              {owned[card.id] && (
                <div className="own-qty">
                  <span>{t.cardModal.copies}</span>
                  <div className="how-many__stepper">
                    <button type="button" onClick={() => setCopies(card.id, qtyOf(owned[card.id]) - 1)} disabled={qtyOf(owned[card.id]) <= 1} aria-label={t.cardModal.less}>
                      <Minus size={15} />
                    </button>
                    <input
                      key={qtyOf(owned[card.id])}
                      type="number"
                      min="1"
                      defaultValue={qtyOf(owned[card.id])}
                      onChange={(e) => Number(e.target.value) >= 1 && setCopies(card.id, Number(e.target.value))}
                      onFocus={(e) => e.target.select()}
                      aria-label={t.cardModal.copies}
                    />
                    <button type="button" onClick={() => setCopies(card.id, qtyOf(owned[card.id]) + 1)} aria-label={t.cardModal.more}>
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              )}
              {/* Wishlist : « Combien ? » avant d'ajouter */}
              <div className="own-wrap" ref={wishWrap}>
                <button
                  type="button"
                  className={`card-modal__own ${wished[card.id] ? 'is-remove' : 'is-wish'}`}
                  onClick={() => (wished[card.id] ? removeWish(card.id) : setAsk(ask?.mode === 'wish' ? null : { mode: 'wish', n: 1, folder: '' }))}
                  aria-pressed={Boolean(wished[card.id])}
                >
                  {wished[card.id] ? <HeartOff size={16} /> : <Heart size={16} />}
                  {wished[card.id] ? t.cardModal.removeWish : t.cardModal.addWish}
                </button>
                {ask?.mode === 'wish' && <HowMany ask={ask} setAsk={setAsk} max={Infinity} onConfirm={(n) => addWish(card, n)} folders={[]} />}
              </div>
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

      {printingsOpen && <PrintingsModal card={card} onPick={pickPrinting} onClose={() => setPrintingsOpen(false)} />}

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
