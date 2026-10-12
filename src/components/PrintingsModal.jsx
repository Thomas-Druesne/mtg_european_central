import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Filter, X } from 'lucide-react'
import { matchesWords } from '../data/scryfall'
import { useLanguage } from '../i18n/LanguageContext'
import './CardModal.css'
import './PrintingsModal.css'

const CLOSE_MS = 200
const MAX_PAGES = 3
const cache = new Map()

// Toutes les éditions d'une carte (Scryfall, `prints_search_uri`), de la plus récente à la plus ancienne.
function loadPrintings(card) {
  const key = card.oracle_id || card.name
  if (!cache.has(key)) {
    const load = (async () => {
      const all = []
      let url = card.prints_search_uri
      for (let page = 0; url && page < MAX_PAGES; page++) {
        const res = await fetch(url)
        if (!res.ok) throw new Error(res.status)
        const json = await res.json()
        all.push(...json.data)
        url = json.has_more ? json.next_page : null
      }
      return all.sort((a, b) => b.released_at.localeCompare(a.released_at) || a.set.localeCompare(b.set))
    })()
    cache.set(key, load.catch((e) => (cache.delete(key), Promise.reject(e))))
  }
  return cache.get(key)
}

const imageOf = (c) => c.image_uris?.normal || c.card_faces?.[0]?.image_uris?.normal

/** Fenêtre « Changer la version » : toutes les éditions de la carte, défilement horizontal. */
export default function PrintingsModal({ card, onPick, onClose }) {
  const { t, locale } = useLanguage()
  const dialog = useRef(null)
  const strip = useRef(null)
  const [state, setState] = useState({ list: null, error: false })
  const [filter, setFilter] = useState('')

  useEffect(() => {
    dialog.current?.showModal()
    loadPrintings(card).then(
      (list) => setState({ list, error: false }),
      () => setState({ list: null, error: true }),
    )
  }, [card])

  // L'édition actuelle est amenée au centre dès l'arrivée de la liste.
  useEffect(() => {
    strip.current?.querySelector('.printing.is-current')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [state.list])

  // Défilement animé : toutes les entrées (molette, flèches, inertie après un glissement) déplacent une cible,
  // et la bande la rejoint en douceur à chaque image.
  const target = useRef(0)
  const frame = useRef(0)
  const maxLeft = () => strip.current.scrollWidth - strip.current.clientWidth
  const glide = () => {
    const el = strip.current
    if (!el) return
    const gap = target.current - el.scrollLeft
    if (Math.abs(gap) < 0.5) {
      el.scrollLeft = target.current
      frame.current = 0
      return
    }
    el.scrollLeft += gap * 0.16
    frame.current = requestAnimationFrame(glide)
  }
  const moveTo = (left) => {
    target.current = Math.max(0, Math.min(maxLeft(), left))
    if (!frame.current) frame.current = requestAnimationFrame(glide)
  }
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  // Molette verticale → défilement horizontal (écouteur natif : React ne permet pas d'annuler le défilement vertical).
  useEffect(() => {
    const el = strip.current
    if (!el) return
    const wheel = (e) => {
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      if (!delta) return
      e.preventDefault()
      // Position visée : on part de la cible en cours pour que les crans de molette s'additionnent.
      if (!frame.current) target.current = el.scrollLeft
      moveTo(target.current + delta * (e.deltaMode === 1 ? 32 : 1.4))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
    // moveTo ne dépend que de refs : inutile de relancer l'écouteur à chaque rendu.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [state.list])

  // Cliquer-glisser : la bande suit la souris, puis continue sur sa lancée (inertie). Un glissement ne choisit aucune édition.
  const drag = useRef(null)
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    cancelAnimationFrame(frame.current)
    frame.current = 0
    drag.current = { x: e.clientX, left: strip.current.scrollLeft, moved: false, last: e.clientX, lastT: e.timeStamp, v: 0 }
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d) return
    if (!d.moved && Math.abs(e.clientX - d.x) > 5) {
      d.moved = true
      strip.current.classList.add('is-dragging')
      strip.current.setPointerCapture(e.pointerId)
    }
    if (!d.moved) return
    strip.current.scrollLeft = d.left - (e.clientX - d.x)
    // Vitesse lissée (px par ms) pour l'inertie au relâchement.
    const dt = e.timeStamp - d.lastT
    if (dt > 0) d.v = d.v * 0.6 + ((d.last - e.clientX) / dt) * 0.4
    d.last = e.clientX
    d.lastT = e.timeStamp
  }
  const endDrag = (e) => {
    const d = drag.current
    strip.current?.classList.remove('is-dragging')
    if (d?.moved) {
      // Le clic qui suit le relâchement est ignoré (capture) ; la marque est retirée juste après.
      setTimeout(() => (drag.current = null))
      const idle = e.timeStamp - d.lastT > 80 // main immobile avant de lâcher : pas d'inertie
      target.current = strip.current.scrollLeft
      if (!idle) moveTo(target.current + d.v * 260)
    } else drag.current = null
  }
  const swallowClick = (e) => {
    if (drag.current?.moved) {
      e.stopPropagation()
      e.preventDefault()
    }
  }

  const close = () => dialog.current?.close()
  const scrollBy = (dir) => {
    if (!frame.current) target.current = strip.current.scrollLeft
    moveTo(target.current + dir * strip.current.clientWidth * 0.8)
  }
  const eur = (v) => (v ? Number(v).toLocaleString(locale, { style: 'currency', currency: 'EUR' }) : null)
  const shown = state.list?.filter((p) => matchesWords(filter, p.set_name, p.set, p.released_at.slice(0, 4)))

  return (
    <dialog ref={dialog} className="card-modal card-printings" onClose={(e) => e.target === e.currentTarget && setTimeout(onClose, CLOSE_MS)} onClick={(e) => e.target === dialog.current && close()}>
      <div className="printings-box">
        <header className="card-modal__head">
          <div>
            <h2>{t.cardModal.switchTitle(card.name)}</h2>
            {state.list && <p>{t.cardModal.versions(state.list.length)}</p>}
          </div>
          <button type="button" className="card-modal__close" onClick={close} aria-label={t.cardModal.close}>
            <X size={20} />
          </button>
        </header>

        {state.error && <p className="card-modal__status">{t.cardModal.versionsError}</p>}
        {!state.list && !state.error && <p className="card-modal__status">{t.cardModal.loading}</p>}

        {shown && (
          <>
            <div className="printings-tools">
              <label className="printings-filter">
                <Filter size={15} />
                <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t.cardModal.filterSets} />
              </label>
              <span className="printings-arrows">
                <button type="button" onClick={() => scrollBy(-1)} aria-label={t.cardModal.prev}>
                  <ChevronLeft size={18} />
                </button>
                <button type="button" onClick={() => scrollBy(1)} aria-label={t.cardModal.next}>
                  <ChevronRight size={18} />
                </button>
              </span>
            </div>

            {!shown.length && <p className="card-modal__status">{t.cardModal.noVersion}</p>}
            <ul ref={strip} className="printings-strip" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag} onClickCapture={swallowClick}>
              {shown.map((p) => {
                const current = p.id === card.id
                const foil = p.finishes?.some((f) => f !== 'nonfoil') && (p.prices?.eur_foil || p.prices?.eur_etched)
                return (
                  <li key={p.id} className={`printing${current ? ' is-current' : ''}`}>
                    <button type="button" className="printing__art" onClick={() => onPick(p)} aria-label={`${t.cardModal.select} : ${p.set_name}`}>
                      <img src={imageOf(p)} alt={`${p.name} · ${p.set_name}`} loading="lazy" />
                      {current && (
                        <span className="printing__check">
                          <Check size={40} strokeWidth={3} />
                        </span>
                      )}
                    </button>
                    <div className="printing__info">
                      <span className="printing__year">{p.released_at.slice(0, 4)}</span>
                      <strong>{p.set_name}</strong>
                      <span>
                        {t.cardModal.rarity[p.rarity] || p.rarity} · {p.set.toUpperCase()} ({p.collector_number})
                      </span>
                      <span className="printing__price">
                        {eur(p.prices?.eur) || t.cardModal.noPrice}
                        {foil && <em> / {eur(p.prices.eur_foil || p.prices.eur_etched)}</em>}
                      </span>
                      <button type="button" className="printing__select" onClick={() => onPick(p)} disabled={current}>
                        {current ? t.cardModal.currentVersion : t.cardModal.select}
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </dialog>
  )
}
