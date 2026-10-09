import { useDeferredValue, useEffect, useState } from 'react'
import { ArrowLeft, Search } from 'lucide-react'
import { Link } from '../router/Router'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './RulesPage.css'

// Règle-titre : intitulé court sans point final (« 702.19. Trample ») ; ses sous-règles (702.19a…) le suivent.
const isHeading = (r) => r.text.length < 60 && !/[.:]$/.test(r.text)

// Recherche sur le numéro (« 702 », « 702.19b ») ou sur les titres : section, chapitre ou règle-titre.
function filterRules(cr, query) {
  const q = query.trim().toLowerCase()
  if (!q) return cr.sections
  const byNumber = /^\d/.test(q)
  return cr.sections
    .map((s) => ({
      ...s,
      chapters: s.chapters
        .map((c) => {
          if (byNumber) return { ...c, rules: `${c.id}.`.startsWith(q) ? c.rules : c.rules.filter((r) => r.id.startsWith(q)) }
          if (`${s.title} ${c.title}`.toLowerCase().includes(q)) return c
          const heads = c.rules.filter((r) => isHeading(r) && r.text.toLowerCase().includes(q)).map((r) => r.id)
          return { ...c, rules: c.rules.filter((r) => heads.some((h) => r.id === h || (r.id.startsWith(h) && /[a-z]$/.test(r.id)))) }
        })
        .filter((c) => c.rules.length),
    }))
    .filter((s) => s.chapters.length)
}

export default function RulesPage() {
  const { t, locale } = useLanguage()
  const [cr, setCr] = useState(null)
  const [query, setQuery] = useState('')
  // 3 166 règles affichées : la frappe reste fluide, le filtrage suit juste derrière.
  const deferred = useDeferredValue(query)

  // Règles embarquées dans le bundle (chunk séparé pour ne pas alourdir les autres pages).
  useEffect(() => {
    import('../data/comprehensive-rules.json').then((m) => setCr(m.default))
  }, [])

  const sections = cr ? filterRules(cr, deferred) : []
  const q = deferred.trim().toLowerCase()
  const glossary = cr ? cr.glossary.filter((g) => !q || g.term.toLowerCase().includes(q)) : []

  return (
    <section className="rules-page">
      <Link to="/" className="rules-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="rules-page__header">
        <h1>{t.rules.title}</h1>
        <p>{cr ? t.rules.effective(new Date(cr.effective).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })) : t.rules.subtitle}</p>
      </header>

      <label className="rules-page__search">
        <Search size={16} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.rules.searchPlaceholder} autoFocus />
      </label>

      {!cr && <p className="rules-page__status">{t.rules.loading}</p>}
      {cr && !sections.length && !glossary.length && <p className="rules-page__status">{t.rules.noResult}</p>}

      {sections.map((s) => (
        <div key={s.id} className="rules-page__section">
          <h2 className="rules-page__section-title">
            {s.id}. {s.title}
          </h2>
          {s.chapters.map((c) => (
            <div key={c.id} className="rules-page__chapter">
              <h3>
                {c.id}. {c.title}
              </h3>
              {c.rules.map((r) => (
                <div key={r.id} id={`cr-${r.id}`} className={`cr-rule ${/[a-z]$/.test(r.id) ? 'cr-rule--sub' : ''}`}>
                  <p>
                    <strong>{r.id}</strong> {r.text}
                  </p>
                  {r.examples?.map((ex, i) => (
                    <p key={i} className="cr-rule__example">
                      <em>{t.rules.example}</em> {ex}
                    </p>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}

      {glossary.length > 0 && (
        <div className="rules-page__section">
          <h2 className="rules-page__section-title">{t.rules.glossary}</h2>
          <dl className="cr-glossary">
            {glossary.map((g) => (
              <div key={g.term}>
                <dt>{g.term}</dt>
                <dd>{g.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  )
}
