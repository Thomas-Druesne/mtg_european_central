import { useEffect, useState } from 'react'
import { ArrowLeft, Ban, ChevronDown, ClipboardPaste, FilePlus2, Folder, FolderPlus, Globe, Link2, Lock, Pencil, Search, SlidersHorizontal, Star, Trash2, Upload, X } from 'lucide-react'
import { Link } from '../router/Router'
import Dialog from '../components/Dialog'
import { createFolder, deleteDeck, deleteFolder, toggleFavorite, trySaveDeck, useDecks, useFolders } from '../data/decks'
import { COMMANDER_FORMATS, FORMATS, SCRYFALL_FORMATS } from '../data/formats'
import { matchesWords } from '../data/scryfall'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import '../components/CardModal.css'
import './DecksPage.css'

const EMPTY_ART = 'https://cards.scryfall.io/art_crop/front/2/9/290f4b4f-4f48-4031-b62a-91a0d6716ddd.jpg?1783922681'
const BRACKETS = ['1', '2', '3', '4', '5']
const EMPTY_FILTER = { name: '', format: '', commander: '', companion: '', card: '', board: 'any', bracketOp: 'eq', bracket: '' }
const EMPTY_FORM = { name: '', format: 'commander', commander: '', companion: '', bracket: '', text: '', folder: '', visibility: 'public' }
const VISIBILITY = { public: Globe, unlisted: Link2, private: Lock }
// Formats joués avec un commandant (et des brackets) : le bloc Commandant n'apparaît que pour eux.
const LIST_MODES = { none: Ban, paste: ClipboardPaste, file: Upload }
const SORTS = {
  updated: (a, b) => b.updated.localeCompare(a.updated),
  name: (a, b) => a.name.localeCompare(b.name),
  nameDesc: (a, b) => b.name.localeCompare(a.name),
  format: (a, b) => a.format.localeCompare(b.format) || a.name.localeCompare(b.name),
}
const formatName = (key) => FORMATS.find(([k]) => k === key)?.[1]

function matches(d, f) {
  const boards = f.board === 'main' ? d.mainNames : f.board === 'side' ? d.sideNames : [...d.mainNames, ...d.sideNames, d.commander]
  const bracket = Number(d.bracket)
  const wanted = Number(f.bracket)
  return (
    matchesWords(f.name, d.name) &&
    (!f.format || d.format === f.format) &&
    (!f.commander || (d.commander && matchesWords(f.commander, d.commander))) &&
    (!f.companion || (d.companion && matchesWords(f.companion, d.companion))) &&
    (!f.card || boards.some((n) => n && matchesWords(f.card, n))) &&
    (!f.bracket || (bracket && (f.bracketOp === 'min' ? bracket >= wanted : f.bracketOp === 'max' ? bracket <= wanted : bracket === wanted)))
  )
}

// Ferme la fenêtre qui contient l'élément (animation de sortie comprise).
const closeDialog = (el) => el.closest('dialog')?.close()

// Suggestions de commandants Scryfall pendant la frappe (légaux dans le format si demandé).
function useCommanderSuggestions(query, format, legalOnly) {
  const [names, setNames] = useState([])
  const q = query.trim().replace(/"/g, '')
  useEffect(() => {
    if (q.length < 2) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      const legal = legalOnly && SCRYFALL_FORMATS.has(format) ? ` legal:${format}` : ''
      fetch(`https://api.scryfall.com/cards/search?order=edhrec&q=${encodeURIComponent(`is:commander${legal} name:"${q}"`)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { data: [] }))
        .then((r) => setNames(r.data.slice(0, 12).map((c) => c.name)))
        .catch(() => {})
    }, 300)
    return () => (clearTimeout(timer), ctrl.abort())
  }, [q, format, legalOnly])
  return q.length < 2 ? [] : names
}

// Fenêtre de création / modification d'un deck.
function DeckForm({ initial, folders, saving, onSubmit, d, refused }) {
  const [form, setFormState] = useState(initial)
  const [legalOnly, setLegalOnly] = useState(true)
  const [listMode, setListMode] = useState(initial.text ? 'paste' : 'none')
  const suggestions = useCommanderSuggestions(form.commander, form.format, legalOnly)
  const withCommander = COMMANDER_FORMATS.includes(form.format)
  const set = (key, value) => setFormState((f) => ({ ...f, [key]: value }))
  // Fichier texte lu dans le navigateur puis affiché comme une liste collée.
  const readFile = async (file) => {
    if (!file) return
    set('text', await file.text())
    setListMode('paste')
  }

  return (
    <form className="decks-form" onSubmit={(e) =>
        onSubmit(e, {
          ...form,
          text: listMode === 'none' ? '' : form.text,
          commander: withCommander ? form.commander : '',
          bracket: withCommander ? form.bracket : '',
        })
      }>
      <label>
        <span>{d.fields.name}</span>
        <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} required maxLength={60} autoFocus />
      </label>
      <label>
        <span>{d.fields.format}</span>
        <select value={form.format} onChange={(e) => set('format', e.target.value)}>
          {FORMATS.map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
          <option value="casual">{d.casual}</option>
        </select>
      </label>

      {withCommander && (
        <div className="decks-form__pair decks-commander">
          <div className="decks-form__field">
            <label>
              <span>{d.fields.commander}</span>
              <span className="decks-form__icon">
                <Search size={15} />
                <input type="search" list="decks-commander-suggestions" value={form.commander} onChange={(e) => set('commander', e.target.value)} placeholder={d.commanderPlaceholder} />
              </span>
              <datalist id="decks-commander-suggestions">
                {suggestions.map((n) => (
                  <option key={n} value={n} />
                ))}
              </datalist>
            </label>
            <label className="decks-check">
              <input type="checkbox" checked={legalOnly} onChange={(e) => setLegalOnly(e.target.checked)} /> {d.legalOnly}
            </label>
          </div>
          <label>
            <span>{d.fields.bracket}</span>
            <select value={form.bracket} onChange={(e) => set('bracket', e.target.value)}>
              <option value="">{d.noBracket}</option>
              {BRACKETS.map((b) => (
                <option key={b} value={b}>
                  {d.brackets[b]}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <details className="decks-adv">
        <summary>
          <ChevronDown size={16} /> {d.advanced}
        </summary>
        <div className="decks-adv__body">
          <label>
            <span>{d.fields.folder}</span>
            <select value={form.folder} onChange={(e) => set('folder', e.target.value)}>
              <option value="">{d.noFolder}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="decks-seg">
            <legend>{d.fields.visibility}</legend>
            {Object.entries(VISIBILITY).map(([k, Icon]) => (
              <label key={k} className={form.visibility === k ? 'is-on' : ''}>
                <input type="radio" name="visibility" checked={form.visibility === k} onChange={() => set('visibility', k)} />
                <Icon size={15} /> {d.visibilities[k]}
              </label>
            ))}
          </fieldset>
          <label>
            <span>{d.fields.companion}</span>
            <input type="text" value={form.companion} onChange={(e) => set('companion', e.target.value)} placeholder={d.optional} />
          </label>
        </div>
      </details>

      <fieldset className="decks-seg">
        <legend>
          {d.existingList} <em>({d.optional.toLowerCase()})</em>
        </legend>
        {Object.entries(LIST_MODES).map(([k, Icon]) => (
          <label key={k} className={listMode === k ? 'is-on' : ''}>
            <input type="radio" name="listMode" checked={listMode === k} onChange={() => setListMode(k)} />
            <Icon size={15} /> {d.listModes[k]}
          </label>
        ))}
      </fieldset>
      {listMode === 'paste' && (
        <textarea value={form.text} onChange={(e) => set('text', e.target.value)} rows={10} placeholder={d.listPlaceholder} aria-label={d.fields.list} />
      )}
      {listMode === 'file' && (
        <label className="decks-drop">
          <Upload size={22} />
          <span>{d.chooseFile}</span>
          <input type="file" accept=".txt,.dec,.dek,.csv,text/plain" onChange={(e) => readFile(e.target.files[0])} />
        </label>
      )}

      {refused && (
        <p className="decks-error" role="alert">
          {refused}
        </p>
      )}

      <footer className="decks-form__foot">
        <button type="button" className="decks-ghost" onClick={(e) => closeDialog(e.currentTarget)}>
          {d.cancel}
        </button>
        <button type="submit" className="decks-cta" disabled={saving}>
          {saving ? d.saving : initial.name ? d.save : d.create}
        </button>
      </footer>
    </form>
  )
}

export default function DecksPage() {
  const { t, locale } = useLanguage()
  const d = t.decks
  const decks = Object.values(useDecks())
  const folders = Object.values(useFolders()).sort((a, b) => a.name.localeCompare(b.name))
  const [shelf, setShelf] = useState('all') // all | fav | id de dossier
  const [folderOpen, setFolderOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(EMPTY_FILTER)
  const [draft, setDraft] = useState(EMPTY_FILTER)
  const [sort, setSort] = useState('updated')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [editing, setEditing] = useState(null) // null | { deck?, form }
  const [saving, setSaving] = useState(false)
  const [unknown, setUnknown] = useState(null)

  const active = Object.keys(EMPTY_FILTER).filter((k) => k !== 'board' && k !== 'bracketOp' && filter[k]).length
  const inShelf = (x) => shelf === 'all' || (shelf === 'fav' ? x.favorite : x.folder === shelf)
  // Favoris toujours en tête, puis le tri choisi.
  const visible = decks
    .filter((x) => inShelf(x) && matchesWords(query, x.name, x.commander || '') && matches(x, filter))
    .sort((a, b) => !!b.favorite - !!a.favorite || SORTS[sort](a, b))
  const shelves = [
    ['all', d.all, decks.length],
    ['fav', d.favorites, decks.filter((x) => x.favorite).length],
    ...folders.map((f) => [f.id, f.name, decks.filter((x) => x.folder === f.id).length]),
  ]
  const commanders = [...new Set(decks.map((x) => x.commander).filter(Boolean))]

  // Nouveau deck : rangé d'office dans le dossier affiché.
  const startEdit = (deck) => setEditing({ deck, form: deck ? { ...EMPTY_FORM, ...deck } : { ...EMPTY_FORM, folder: folders.some((f) => f.id === shelf) ? shelf : '' } })
  const submit = async (e, values) => {
    e.preventDefault()
    const form = e.currentTarget
    setSaving(true)
    try {
      const { deck, unknown: missing, illegal, saved } = await trySaveDeck(values, editing.deck)
      if (!saved) {
        // Rien n'est enregistré : la fenêtre reste ouverte et liste les cartes à retirer.
        setEditing((prev) => ({ ...prev, illegal, illegalFormat: values.format }))
        return
      }
      setUnknown(missing.length ? { name: deck.name, cards: missing } : null)
      closeDialog(form)
    } catch {
      setUnknown({ error: true })
    } finally {
      setSaving(false)
    }
  }
  const remove = (deck) => window.confirm(d.confirmDelete(deck.name)) && deleteDeck(deck.id)
  const removeFolder = (f) => {
    if (!window.confirm(d.confirmDeleteFolder(f.name))) return
    deleteFolder(f.id)
    setShelf('all')
  }
  const updated = (iso) => new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })

  return (
    <section className="articles-page">
      <Link to="/" className="articles-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="decks-head">
        <div>
          <h1>{d.title}</h1>
          <span className="decks-new-row">
            <button type="button" className="decks-new" onClick={() => startEdit(null)}>
              <FilePlus2 size={16} /> {d.newDeck}
            </button>
            <button type="button" className="decks-new" onClick={() => setFolderOpen(true)}>
              <FolderPlus size={16} /> {d.newFolder}
            </button>
          </span>
        </div>
        <div className="decks-tools">
          <label className="collection-search decks-search">
            <Search size={16} />
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={d.search} />
          </label>
          <button type="button" className="decks-tool" onClick={() => (setDraft(filter), setFiltersOpen(true))}>
            <SlidersHorizontal size={16} /> {d.filters}
            {active > 0 && <span className="decks-badge">{active}</span>}
          </button>
          <select className="decks-tool" value={sort} onChange={(e) => setSort(e.target.value)} aria-label={d.sortLabel}>
            {Object.keys(SORTS).map((k) => (
              <option key={k} value={k}>
                {d.sorts[k]}
              </option>
            ))}
          </select>
        </div>
      </header>

      {(decks.length > 0 || folders.length > 0) && (
        <nav className="decks-shelves" aria-label={d.fields.folder}>
          {shelves.map(([id, label, n]) => {
            const folder = folders.find((f) => f.id === id)
            return (
              <span key={id} className={`decks-shelf${shelf === id ? ' is-on' : ''}`}>
                <button type="button" onClick={() => setShelf(id)} aria-pressed={shelf === id}>
                  {id === 'fav' ? <Star size={14} /> : folder ? <Folder size={14} /> : null} {label} <small>{n}</small>
                </button>
                {folder && (
                  <button type="button" className="decks-shelf__del" onClick={() => removeFolder(folder)} aria-label={d.deleteFolder} title={d.deleteFolder}>
                    <X size={13} />
                  </button>
                )}
              </span>
            )
          })}
        </nav>
      )}

      <p className="decks-count">{d.count(visible.length, decks.length)}</p>

      {unknown && (
        <p className="decks-warning" role="status">
          {unknown.error ? d.buildError : d.unknown(unknown.name, unknown.cards.join(', '))}
          <button type="button" onClick={() => setUnknown(null)} aria-label={t.cardModal.close}>
            <X size={14} />
          </button>
        </p>
      )}

      {!decks.length ? (
        <div className="decks-empty">
          <div className="decks-empty__ghosts" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="decks-empty__body">
            <img src={EMPTY_ART} alt="" />
            <h2>{d.emptyTitle}</h2>
            <p>{d.emptyText}</p>
            <button type="button" className="decks-cta" onClick={() => startEdit(null)}>
              {d.createFirst}
            </button>
          </div>
        </div>
      ) : (
        <>
          {!visible.length && <p className="articles-page__status">{d.noMatch}</p>}
          <ul className="deck-list">
            {visible.map((x) => (
              <li key={x.id} className="deck-item">
                <Link to={`/decks/${x.id}`} className="deck-item__main">
                  <span className="deck-item__art">{x.art && <img src={x.art} alt={x.artCard || ''} loading="lazy" />}</span>
                  <span className="deck-item__info">
                    <strong>
                      {x.name}
                      {x.visibility === 'private' && <Lock size={13} aria-label={d.visibilities.private} />}
                      {x.visibility === 'unlisted' && <Link2 size={13} aria-label={d.visibilities.unlisted} />}
                    </strong>
                    <span className="deck-item__colors">
                      {x.colors.map((c) => (
                        <img key={c} src={`https://svgs.scryfall.io/card-symbols/${c}.svg`} alt={c} />
                      ))}
                      {x.commander && <em>{x.commander}</em>}
                    </span>
                  </span>
                  <span className="deck-item__format">
                    {formatName(x.format) || d.casual}
                    {x.bracket && <small>{d.bracketShort(x.bracket)}</small>}
                  </span>
                  <span className="deck-item__count">
                    {x.count} <small>{d.cards}</small>
                    {x.sideCount > 0 && <small> + {x.sideCount}</small>}
                  </span>
                  <span className="deck-item__date">{updated(x.updated)}</span>
                </Link>
                <span className="deck-item__actions">
                  <button
                    type="button"
                    className={x.favorite ? 'is-fav' : ''}
                    onClick={() => toggleFavorite(x.id)}
                    aria-pressed={!!x.favorite}
                    aria-label={d.favorite}
                    title={d.favorite}
                  >
                    <Star size={16} fill={x.favorite ? 'currentColor' : 'none'} />
                  </button>
                  <button type="button" onClick={() => startEdit(x)} aria-label={d.edit} title={d.edit}>
                    <Pencil size={16} />
                  </button>
                  <button type="button" onClick={() => remove(x)} aria-label={d.delete} title={d.delete}>
                    <Trash2 size={16} />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {filtersOpen && (
        <Dialog title={d.filters} onClose={() => setFiltersOpen(false)} closeLabel={t.cardModal.close}>
          <form
              className="decks-form"
              onSubmit={(e) => {
                e.preventDefault()
                setFilter(draft)
                closeDialog(e.currentTarget)
              }}
            >
              <label>
                <span>{d.fields.name}</span>
                <input type="search" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
              </label>
              <label>
                <span>{d.fields.format}</span>
                <select value={draft.format} onChange={(e) => setDraft({ ...draft, format: e.target.value })}>
                  <option value="">{d.allFormats}</option>
                  {FORMATS.map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                  <option value="casual">{d.casual}</option>
                </select>
              </label>
              <label>
                <span>{d.fields.commander}</span>
                <input type="search" list="decks-commanders" value={draft.commander} onChange={(e) => setDraft({ ...draft, commander: e.target.value })} />
                <datalist id="decks-commanders">
                  {commanders.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>
              <label>
                <span>{d.fields.companion}</span>
                <input type="search" value={draft.companion} onChange={(e) => setDraft({ ...draft, companion: e.target.value })} />
              </label>
              <div className="decks-form__pair">
                <label>
                  <span>{d.fields.card}</span>
                  <input type="search" value={draft.card} onChange={(e) => setDraft({ ...draft, card: e.target.value })} />
                </label>
                <label>
                  <span>{d.fields.board}</span>
                  <select value={draft.board} onChange={(e) => setDraft({ ...draft, board: e.target.value })}>
                    {['any', 'main', 'side'].map((b) => (
                      <option key={b} value={b}>
                        {d.boards[b]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="decks-form__pair">
                <label>
                  <span>{d.fields.bracket}</span>
                  <select value={draft.bracketOp} onChange={(e) => setDraft({ ...draft, bracketOp: e.target.value })}>
                    {['eq', 'min', 'max'].map((o) => (
                      <option key={o} value={o}>
                        {d.ops[o]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>&nbsp;</span>
                  <select value={draft.bracket} onChange={(e) => setDraft({ ...draft, bracket: e.target.value })}>
                    <option value="">{d.anyBracket}</option>
                    {BRACKETS.map((b) => (
                      <option key={b} value={b}>
                        {d.brackets[b]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <footer className="decks-form__foot">
                <button type="button" className="decks-ghost" onClick={() => (setDraft(EMPTY_FILTER), setFilter(EMPTY_FILTER))}>
                  {d.reset}
                </button>
                <button type="submit" className="decks-cta">
                  {d.apply}
                </button>
              </footer>
            </form>
        </Dialog>
      )}

      {editing && (
        <Dialog title={editing.deck ? d.editTitle : d.newDeck} onClose={() => setEditing(null)} closeLabel={t.cardModal.close} saveOnDismiss>
          <DeckForm initial={editing.form} folders={folders} saving={saving} onSubmit={submit} d={d} refused={editing.illegal?.length ? t.deckPage.refused(formatName(editing.illegalFormat) || d.casual, editing.illegal.join(', ')) : null} />
        </Dialog>
      )}

      {folderOpen && (
        <Dialog title={d.newFolder} onClose={() => setFolderOpen(false)} closeLabel={t.cardModal.close} saveOnDismiss>
          <form
            className="decks-form"
            onSubmit={(e) => {
              e.preventDefault()
              setShelf(createFolder(e.currentTarget.elements.folderName.value))
              closeDialog(e.currentTarget)
            }}
          >
            <label>
              <span>{d.folderName}</span>
              <input name="folderName" type="text" required maxLength={40} autoFocus />
            </label>
            <footer className="decks-form__foot">
              <button type="button" className="decks-ghost" onClick={(e) => closeDialog(e.currentTarget)}>
                {d.cancel}
              </button>
              <button type="submit" className="decks-cta">
                {d.create}
              </button>
            </footer>
          </form>
        </Dialog>
      )}

    </section>
  )
}
