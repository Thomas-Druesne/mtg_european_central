import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Coins, Download, Minus, Plus, Search, Share2, Trash2, Upload, X } from 'lucide-react'
import { Link } from '../router/Router'
import CardModal from '../components/CardModal'
import Dialog from '../components/Dialog'
import useCardSearch from '../data/useCardSearch'
import { csvEntries } from '../data/collectionCsv'
import { findCard, lookupCards } from '../data/scryfall'
import { addWish, clearWishlist, removeWish, setWishQty, useWishlist, wishCount, wishText } from '../data/wishlist'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './CollectionPage.css'
import './DecksPage.css'
import '../components/AddToCollection.css'
import './WishlistPage.css'

// Hoarding Dragon
const EMPTY_ART = 'https://cards.scryfall.io/art_crop/front/c/3/c3a35b3b-0c92-4b40-8210-86a5b5f275eb.jpg?1783908925'

const download = (name, text, type) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

/** Liste de souhaits : cartes à acheter ou échanger, avec quantités, valeur estimée, partage et export. */
export default function WishlistPage() {
  const { t, locale } = useLanguage()
  const w = t.wishlist
  const wish = useWishlist()
  const cards = Object.values(wish).sort((a, b) => a.name.localeCompare(b.name))
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState(null)
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState(null) // null | { kind: 'clear' | 'import', entries? }
  const results = useCardSearch(query)
  const [cursor, setCursor] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const list = useRef(null)
  const box = useRef(null)
  const eur = (v) => v.toLocaleString(locale, { style: 'currency', currency: 'EUR' })
  const total = cards.reduce((sum, c) => sum + (c.eur || 0) * c.qty, 0)

  // La ligne choisie au clavier reste visible ; un clic ailleurs referme la liste.
  useEffect(() => {
    list.current?.children[cursor]?.scrollIntoView({ block: 'nearest' })
  }, [cursor])
  useEffect(() => {
    const away = (e) => !box.current?.contains(e.target) && setMenuOpen(false)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [])
  const add = (card) => {
    addWish(card)
    setStatus(w.added(card.name))
    setQuery('')
    setMenuOpen(false)
  }
  const onKey = (e) => {
    if (!results.list.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setMenuOpen(true)
      setCursor((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + results.list.length) % results.list.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      add(results.list[cursor] || results.list[0])
    } else if (e.key === 'Escape') setMenuOpen(false)
  }
  const share = async () => {
    try {
      await navigator.clipboard.writeText(wishText(wish))
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* presse-papiers refusé : rien à faire */
    }
  }
  const exportCsv = () => {
    const rows = ['Count,Name,Edition,Collector Number', ...cards.map((c) => [c.qty, c.name, c.set.toUpperCase(), c.number].map(csvCell).join(','))]
    download('wishlist.csv', rows.join('\n'), 'text/csv')
  }
  // Import : le fichier est lu tout de suite, mais rien n'est ajouté avant la confirmation.
  const pickFile = async (file) => {
    setStatus('')
    try {
      const entries = csvEntries(await file.text())
      if (entries.length) setConfirm({ kind: 'import', entries })
      else setStatus(w.importError)
    } catch {
      setStatus(w.importError)
    }
  }
  const runImport = async (entries) => {
    const found = await lookupCards(entries.map((e) => (e.set && e.number ? { set: e.set, collector_number: e.number } : { name: e.name })))
    let done = 0
    for (const e of entries) {
      const card = found.get(e.set + '/' + e.number) || findCard(found, e.name)
      if (!card) continue
      addWish(card, e.qty)
      done++
    }
    setStatus(w.imported(done, entries.length - done))
  }
  const onConfirm = async (e) => {
    const { kind, entries } = confirm
    e.currentTarget.closest('dialog')?.close()
    if (kind === 'clear') clearWishlist()
    else await runImport(entries)
  }
  return (
    <section className="articles-page">
      <Link to="/" className="articles-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="wish-head">
        <h1>{w.title}</h1>
        <div className="wish-tools">
          <button type="button" onClick={share} disabled={!cards.length}>
            <Share2 size={16} /> {copied ? w.copied : w.share}
          </button>
          <button type="button" onClick={() => document.getElementById('wish-import').click()}>
            <Upload size={16} /> {w.importCsv}
          </button>
          <input
            id="wish-import"
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              const file = e.target.files[0]
              e.target.value = ''
              if (file) pickFile(file)
            }}
          />
          <button type="button" onClick={exportCsv} disabled={!cards.length}>
            <Download size={16} /> {w.exportCsv}
          </button>
          <button type="button" className="is-danger" onClick={() => setConfirm({ kind: 'clear' })} disabled={!cards.length}>
            <Trash2 size={16} /> {w.clear}
          </button>
        </div>
        <div className="wish-search" ref={box}>
          <label className="collection-search decks-search">
            <Search size={16} />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setCursor(0)
                setMenuOpen(true)
                setStatus('')
              }}
              onKeyDown={onKey}
              onFocus={() => setMenuOpen(true)}
              placeholder={w.search}
              role="combobox"
              aria-expanded={menuOpen && results.list.length > 0}
              aria-controls="wish-results"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          {menuOpen && results.active && (
            <div className="wish-results">
              {results.pending && <p className="add__empty">{t.collection.add.searching}</p>}
              {!results.pending && results.error && <p className="add__empty">{t.collection.add.error}</p>}
              {!results.pending && !results.error && !results.list.length && <p className="add__empty">{t.collection.add.none}</p>}
              {!results.pending && results.list.length > 0 && (
                <ul ref={list} id="wish-results" role="listbox" className="add__list">
                  {results.list.map((c, i) => (
                    <li key={c.id} role="option" aria-selected={i === cursor} className={i === cursor ? 'is-active' : ''} onPointerEnter={() => setCursor(i)} onClick={() => add(c)}>
                      <img src={`https://svgs.scryfall.io/sets/${c.set}.svg`} alt="" loading="lazy" className="add__seticon" />
                      <span>
                        <strong>{c.name}</strong>
                        <small>
                          {c.set_name} · #{c.collector_number} · {c.released_at.slice(0, 4)}
                        </small>
                      </span>
                      <Plus size={16} className="wish-results__plus" />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </header>
      {status && <p className="decks-warning" role="status">{status}</p>}

      {cards.length > 0 ? (
        <div className="wish-body">
          <aside className="wish-summary" aria-label={w.summary}>
            <strong>{w.cards(wishCount(wish))}</strong>
            <span>
              <Coins size={16} /> {eur(total)}
            </span>
            <small>{w.value}</small>
          </aside>
          <ul className="wish-list">
            {cards.map((c, i) => (
              <li key={c.id}>
                <span className="wish-qty">
                  <button type="button" onClick={() => setWishQty(c.id, c.qty - 1)} disabled={c.qty <= 1} aria-label={w.less}>
                    <Minus size={13} />
                  </button>
                  <b>{c.qty}</b>
                  <button type="button" onClick={() => setWishQty(c.id, c.qty + 1)} aria-label={w.moreCopy}>
                    <Plus size={13} />
                  </button>
                </span>
                <button type="button" className="wish-name" onClick={() => setOpen({ list: cards, index: i })}>
                  <strong>{c.name}</strong>
                  <small>
                    {c.setName} · #{c.number}
                  </small>
                </button>
                <span className="wish-price">{c.eur ? eur(c.eur * c.qty) : '—'}</span>
                <button type="button" className="wish-del" onClick={() => removeWish(c.id)} aria-label={w.remove} title={w.remove}>
                  <X size={15} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="decks-empty">
          <div className="decks-empty__ghosts coll-ghosts" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <div className="decks-empty__body">
            <img src={EMPTY_ART} alt="" />
            <h2>{w.emptyTitle}</h2>
            <p>{w.emptyText}</p>
          </div>
        </div>
      )}

      {confirm && (
        <Dialog title={confirm.kind === 'clear' ? w.clear : w.importCsv} onClose={() => setConfirm(null)} closeLabel={t.cardModal.close}>
          <div className="decks-form">
            <p className="wish-confirm">{confirm.kind === 'clear' ? w.clearConfirm : w.importConfirm(confirm.entries.length)}</p>
            <footer className="decks-form__foot">
              <button type="button" className="decks-ghost" onClick={(e) => e.currentTarget.closest('dialog')?.close()}>
                {w.cancel}
              </button>
              <button type="button" className={confirm.kind === 'clear' ? 'wish-danger' : 'decks-cta'} onClick={onConfirm}>
                {w.confirm}
              </button>
            </footer>
          </div>
        </Dialog>
      )}

      {open && <CardModal cards={open.list} index={open.index} onChange={(index) => setOpen({ ...open, index })} onClose={() => setOpen(null)} />}
    </section>
  )
}
