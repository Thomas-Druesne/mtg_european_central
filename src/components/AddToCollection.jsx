import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Layers, Minus, Plus, Search } from 'lucide-react'
import Dialog from './Dialog'
import Dropdown from './Dropdown'
import PrintingsModal from './PrintingsModal'
import { addOwned, useCollFolders } from '../data/collection'
import useCardSearch from '../data/useCardSearch'
import { useLanguage } from '../i18n/LanguageContext'
import './AddToCollection.css'

const CONDITIONS = ['M', 'NM', 'LP', 'MP', 'HP', 'DMG']
const LANGS = ['en', 'fr', 'de', 'it', 'es', 'pt', 'ja', 'ko', 'ru', 'zhs', 'zht']
const imageOf = (c) => c.image_uris?.normal || c.card_faces?.[0]?.image_uris?.normal
const fresh = (card, folder) => ({ folder, qty: 1, condition: 'NM', lang: 'en', paid: '', finish: card.finishes?.[0] || 'nonfoil', place: 'paper', notes: '', alter: false, playtest: false })

/** Fenêtre « Ajouter à ma collection » : recherche d'une édition, puis fiche d'exemplaire (quantité, état, langue, prix…). */
export default function AddToCollection({ onClose, defaultFolder = '' }) {
  const { t, locale } = useLanguage()
  const a = t.collection.add
  const folders = Object.values(useCollFolders()).sort((x, y) => x.name.localeCompare(y.name))
  const [query, setQuery] = useState('')
  const [card, setCard] = useState(null)
  const [form, setForm] = useState(null)
  const [cursor, setCursor] = useState(0)
  const [switching, setSwitching] = useState(false)
  const [message, setMessage] = useState('')
  const [menuOpen, setMenuOpen] = useState(true)
  const root = useRef(null)
  const results = useCardSearch(query)
  const input = useRef(null)
  const list = useRef(null)

  const names = useMemo(() => new Intl.DisplayNames(locale, { type: 'language' }), [locale])
  const langLabel = (code) => {
    try {
      const n = names.of({ zhs: 'zh-Hans', zht: 'zh-Hant' }[code] || code)
      return n.charAt(0).toLocaleUpperCase(locale) + n.slice(1)
    } catch {
      return code
    }
  }

  useEffect(() => {
    if (!card) input.current?.focus()
  }, [card])
  // La ligne choisie au clavier reste visible dans la liste.
  useEffect(() => {
    list.current?.children[cursor]?.scrollIntoView({ block: 'nearest' })
  }, [cursor])

  const choose = (c) => {
    setCard(c)
    setForm(fresh(c, defaultFolder))
    setMessage('')
  }
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const onKey = (e) => {
    if (!results.list.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setMenuOpen(true)
      setCursor((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + results.list.length) % results.list.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(results.list[cursor] || results.list[0])
    }
  }
  const save = (more) => {
    const price = parseFloat(String(form.paid).replace(',', '.'))
    const qty = Math.max(1, Number(form.qty) || 1)
    addOwned(card, { ...form, qty, paid: Number.isFinite(price) ? price : null })
    if (more) {
      setMessage(a.saved(qty, card.name))
      setCard(null)
      setQuery('')
    } else {
      root.current?.closest('dialog')?.close()
    }
  }

  const finishes = card?.finishes?.length ? card.finishes : ['nonfoil']

  return (
    <Dialog title={a.title} onClose={onClose} closeLabel={t.cardModal.close} wide beforeDismiss={() => card && (save(false), false)}>
      <div ref={root} className="add">
        {!card && (
          <>
            <label className="add__search">
              <Search size={17} />
              <input
                ref={input}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setCursor(0)
                  setMenuOpen(true)
                }}
                onKeyDown={onKey}
                onFocus={() => setMenuOpen(true)}
                placeholder={a.search}
                role="combobox"
                aria-expanded={menuOpen && results.list.length > 0}
                aria-controls="add-results"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <p className="add__hint">{a.hint}</p>
            {message && <p className="add__saved" role="status">{message}</p>}

            {results.active && (
              <div className="add__results">
                {results.pending && <p className="add__empty">{a.searching}</p>}
                {!results.pending && results.error && <p className="add__empty">{a.error}</p>}
                {!results.pending && !results.error && !results.list.length && <p className="add__empty">{a.none}</p>}
                {!results.pending && menuOpen && results.list.length > 0 && (
                  <ul ref={list} id="add-results" role="listbox" className="add__list">
                    {results.list.map((c, i) => (
                      <li key={c.id} role="option" aria-selected={i === cursor} className={i === cursor ? 'is-active' : ''} onPointerEnter={() => setCursor(i)} onClick={() => choose(c)}>
                        <img src={`https://svgs.scryfall.io/sets/${c.set}.svg`} alt="" loading="lazy" className="add__seticon" />
                        <span>
                          <strong>{c.name}</strong>
                          <small>
                            {c.set_name} · #{c.collector_number} · {c.released_at.slice(0, 4)}
                          </small>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}

        {card && form && (
          <div className="add__sheet">
            <div className="add__art">
              <img src={imageOf(card)} alt={card.name} />
              <button type="button" className="add__back" onClick={() => setCard(null)}>
                <ArrowLeft size={15} /> {a.back}
              </button>
            </div>

            <form
              className="add__fields"
              onSubmit={(e) => {
                e.preventDefault()
                save(false)
              }}
            >
              <div className="add__title">
                <h3>{card.name}</h3>
                <button type="button" className="add__edition" onClick={() => setSwitching(true)}>
                  <span>
                    {card.set_name} · #{card.collector_number}
                  </span>
                  <Layers size={14} /> <em>{a.change}</em>
                </button>
              </div>

              <div className="add__row">
                <div className="add__field">
                  <span>{a.qty}</span>
                  <div className="add__stepper">
                    <button type="button" onClick={() => set('qty', Math.max(1, (Number(form.qty) || 1) - 1))} disabled={(Number(form.qty) || 1) <= 1} aria-label={a.less}>
                      <Minus size={15} />
                    </button>
                    <input type="number" min="1" step="1" inputMode="numeric" value={form.qty} onChange={(e) => set('qty', e.target.value === '' ? '' : Math.max(0, Math.floor(Number(e.target.value))))} onBlur={() => set('qty', Math.max(1, Number(form.qty) || 1))} onFocus={(e) => e.target.select()} aria-label={a.qty} />
                    <button type="button" onClick={() => set('qty', (Number(form.qty) || 0) + 1)} aria-label={a.more}>
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
                <div className="add__field">
                  <span>{a.condition}</span>
                  <Dropdown className="add__dd" label={a.condition} value={form.condition} onChange={(v) => set('condition', v)} options={CONDITIONS.map((c) => ({ value: c, label: a.conditions[c] }))} />
                </div>
              </div>

              <div className="add__row">
                <div className="add__field">
                  <span>{a.language}</span>
                  <Dropdown className="add__dd" label={a.language} value={form.lang} onChange={(v) => set('lang', v)} options={LANGS.map((c) => ({ value: c, label: langLabel(c) }))} />
                </div>
                <div className="add__field">
                  <span>{a.finish}</span>
                  <Dropdown className="add__dd" label={a.finish} value={form.finish} onChange={(v) => set('finish', v)} options={finishes.map((f) => ({ value: f, label: a.finishes[f] || f }))} />
                </div>
              </div>

              <div className="add__row">
                <label className="add__field">
                  <span>{a.paid}</span>
                  <input type="text" inputMode="decimal" value={form.paid} onChange={(e) => set('paid', e.target.value)} placeholder="0,00" />
                </label>
                <div className="add__field">
                  <span>{a.place}</span>
                  <Dropdown className="add__dd" label={a.place} value={form.place} onChange={(v) => set('place', v)} options={[{ value: 'paper', label: a.paper }, { value: 'digital', label: a.digital }]} />
                </div>
              </div>

              {folders.length > 0 && (
                <div className="add__field">
                  <span>{t.collectionTools.folder}</span>
                  <Dropdown className="add__dd" label={t.collectionTools.folder} value={form.folder} onChange={(v) => set('folder', v)} options={[{ value: '', label: t.collectionTools.noFolder }, ...folders.map((f) => ({ value: f.id, label: f.name }))]} />
                </div>
              )}

              <div className="add__flags">
                <label>
                  <input type="checkbox" checked={form.alter} onChange={(e) => set('alter', e.target.checked)} /> {a.alter}
                </label>
                <label>
                  <input type="checkbox" checked={form.playtest} onChange={(e) => set('playtest', e.target.checked)} /> {a.playtest}
                </label>
              </div>

              <label className="add__field">
                <span>{a.notes}</span>
                <textarea rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={500} />
              </label>

              <footer className="add__foot">
                <button type="button" className="decks-ghost" onClick={() => save(true)}>
                  {a.saveMore}
                </button>
                <button type="submit" className="decks-cta">
                  {a.saveClose}
                </button>
              </footer>
            </form>
          </div>
        )}
      </div>

      {switching && (
        <PrintingsModal
          card={card}
          onPick={(p) => {
            setCard(p)
            setForm((f) => ({ ...f, finish: p.finishes?.includes(f.finish) ? f.finish : p.finishes?.[0] || 'nonfoil' }))
            setSwitching(false)
          }}
          onClose={() => setSwitching(false)}
        />
      )}
    </Dialog>
  )
}
