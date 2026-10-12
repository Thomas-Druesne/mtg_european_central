const HEAD = ['Count', 'Name', 'Edition', 'Collector Number', 'Condition', 'Language', 'Finish', 'Purchase Price', 'Folder', 'Notes']
const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

// Collection → CSV (une ligne par édition), colonnes proches des exports des sites de collection.
export const toCsv = (cards, folderName) =>
  [HEAD.join(','), ...cards.map((c) => [c.qty || 1, c.name, c.set.toUpperCase(), c.number, c.condition || 'NM', c.lang || 'en', c.finish || 'nonfoil', c.paid ?? '', folderName(c.folder), c.notes || ''].map(cell).join(','))].join('\n')

// Analyse CSV : guillemets, virgules et retours à la ligne dans les champs, séparateur , ou ;
export function parseCsv(text) {
  const sep = text.split('\n', 1)[0].split(';').length > text.split('\n', 1)[0].split(',').length ? ';' : ','
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') quoted = false
      else field += ch
    } else if (ch === '"') quoted = true
    else if (ch === sep) {
      row.push(field)
      field = ''
    }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.some((v) => v.trim())) rows.push(row)
      row = []
    } else field += ch
  }
  row.push(field)
  if (row.some((v) => v.trim())) rows.push(row)
  return rows
}

const COLS = {
  qty: ['count', 'quantity', 'qty', 'amount'],
  name: ['name', 'card', 'card name'],
  set: ['edition', 'set', 'set code', 'set name'],
  number: ['collector number', 'number', 'collector\u2019s number', 'card number'],
  condition: ['condition'],
  lang: ['language', 'lang'],
  finish: ['finish', 'foil', 'printing'],
  paid: ['purchase price', 'price paid', 'price'],
  folder: ['folder', 'binder'],
  notes: ['notes', 'note'],
}

// Lignes du CSV → entrées { qty, name, set, number, condition, lang, finish, paid, folder, notes }.
export function csvEntries(text) {
  const [head, ...rows] = parseCsv(text)
  if (!head) return []
  const names = head.map((h) => h.trim().toLowerCase())
  const at = Object.fromEntries(Object.entries(COLS).map(([k, list]) => [k, names.findIndex((n) => list.includes(n))]))
  if (at.name < 0) return []
  const get = (r, k) => (at[k] >= 0 ? (r[at[k]] || '').trim() : '')
  return rows
    .map((r) => ({
      qty: Math.max(1, parseInt(get(r, 'qty'), 10) || 1),
      name: get(r, 'name'),
      set: get(r, 'set').toLowerCase(),
      number: get(r, 'number'),
      condition: get(r, 'condition').toUpperCase(),
      lang: get(r, 'lang').toLowerCase(),
      finish: get(r, 'finish').toLowerCase(),
      paid: parseFloat(get(r, 'paid').replace(',', '.')),
      folder: get(r, 'folder'),
      notes: get(r, 'notes'),
    }))
    .filter((e) => e.name)
}
