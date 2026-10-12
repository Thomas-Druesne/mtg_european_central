import { useState } from 'react'
import { COLORS, CURVE_MAX, RARITIES, deckStats } from '../data/deckStats'
import { TYPES } from '../data/decklist'
import { useLanguage } from '../i18n/LanguageContext'
import './DeckStats.css'

const symbol = (k) => <img className="stat-symbol" src={`https://svgs.scryfall.io/card-symbols/${k}.svg`} alt={k} />

// Liste de barres horizontales (une seule série : pas de légende, la valeur est écrite au bout de la ligne).
function BarList({ rows, icons = false }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className={`stat-bars${icons ? ' stat-bars--icons' : ''}`}>
      {rows.map((r) => (
        <li key={r.key}>
          <span className="stat-bars__label">{r.label}</span>
          <span className="stat-bars__track">
            <span className="stat-bars__fill" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <strong className="stat-bars__value">{r.value}</strong>
        </li>
      ))}
    </ul>
  )
}

/** Statistiques sous la decklist : courbe de mana, chiffres clés, types, symboles, sources, raretés, prix, main de départ. */
export default function DeckStats({ list }) {
  const { t, locale } = useLanguage()
  const s = t.deckStats
  const [picked, setPicked] = useState(null)

  // Les cartes non reconnues par Scryfall (sans id) n'ont ni coût ni type : elles sont laissées de côté.
  const known = list.main.filter((c) => c.id)
  const unknown = list.main.length - known.length
  const stats = deckStats(known)
  const percent = (v) => v.toLocaleString(locale, { style: 'percent', maximumFractionDigits: 1 })
  const eur = (v) => v.toLocaleString(locale, { style: 'currency', currency: 'EUR' })
  const mvName = (i) => (i === CURVE_MAX ? `${CURVE_MAX}+` : String(i))

  const peak = Math.max(...stats.curve.map((c) => c.permanents + c.spells))
  // +1 : de la place au-dessus de la plus haute colonne pour son nombre
  const top = Math.max(4, Math.ceil((peak + 1) / 4) * 4)
  const ticks = [1, 2, 3, 4].map((n) => (top / 4) * n)
  const chosen = picked !== null ? stats.curve[picked] : null

  const keepable = stats.opening ? stats.opening.slice(2, 5).reduce((a, b) => a + b, 0) : 0

  return (
    <section className="deck-stats" aria-label={s.title}>
      <h2>{s.title}</h2>
      {unknown > 0 && <p className="deck-stats__note">{s.unknown(unknown)}</p>}

      <div className="deck-stats__grid">
        <section className="stat-panel stat-panel--wide">
          <h3>{s.curve}</h3>
          <p className="stat-panel__hint">{s.curveHint}</p>
          <div className="stat-curve">
            <div className="stat-curve__axis" aria-hidden="true">
              <div className="stat-curve__ticks">
                {ticks.map((v) => (
                  <span key={v} style={{ bottom: `${(v / top) * 100}%` }}>
                    {v}
                  </span>
                ))}
              </div>
            </div>
            <div className="stat-curve__plot">
              <div className="stat-curve__ticks" aria-hidden="true">
                {ticks.map((v) => (
                  <i key={v} className="stat-curve__line" style={{ bottom: `${(v / top) * 100}%` }} />
                ))}
              </div>
              {stats.curve.map((c, i) => {
                const n = c.permanents + c.spells
                return (
                  <button
                    key={i}
                    type="button"
                    className={`stat-col${picked === i ? ' is-picked' : ''}`}
                    onClick={() => setPicked(picked === i ? null : i)}
                    aria-pressed={picked === i}
                    aria-label={s.curveTip(mvName(i), n, c.permanents, c.spells)}
                    data-tip={s.curveTip(mvName(i), n, c.permanents, c.spells)}
                  >
                    <span className="stat-col__plot">
                      {n > 0 && (
                        <>
                          <span className="stat-col__total" style={{ bottom: `calc(${(n / top) * 100}% + 4px)` }}>
                            {n}
                          </span>
                          <span className="stat-col__stack" style={{ height: `${(n / top) * 100}%` }}>
                            {c.spells > 0 && <span className="stat-col__seg stat-col__seg--spells" style={{ flexGrow: c.spells }} />}
                            {c.permanents > 0 && <span className="stat-col__seg stat-col__seg--permanents" style={{ flexGrow: c.permanents }} />}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="stat-col__x">{mvName(i)}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <ul className="stat-legend">
            <li>
              <i className="stat-legend__swatch stat-legend__swatch--permanents" /> {s.permanents}
            </li>
            <li>
              <i className="stat-legend__swatch stat-legend__swatch--spells" /> {s.spells}
            </li>
            <li className="stat-legend__axis">{s.mvAxis}</li>
          </ul>
          {chosen && (
            <p className="stat-picked">
              <strong>
                {s.mvAxis} {mvName(picked)}
              </strong>{' '}
              {chosen.cards.map((c) => `${c.qty} ${c.name}`).join(' · ')}
            </p>
          )}
        </section>

        <section className="stat-panel">
          <h3>{s.keyFigures}</h3>
          <dl className="stat-tiles">
            <div>
              <dt>{s.avgMv}</dt>
              <dd>{stats.avgMv.toLocaleString(locale, { maximumFractionDigits: 2, minimumFractionDigits: 2 })}</dd>
              <small>{s.avgMvNote}</small>
            </div>
            <div>
              <dt>{s.cards}</dt>
              <dd>{stats.total}</dd>
              <small>{s.uniqueCards(stats.unique)}</small>
            </div>
            <div>
              <dt>{s.lands}</dt>
              <dd>{stats.lands}</dd>
              <small>{percent(stats.total ? stats.lands / stats.total : 0)}</small>
            </div>
            <div>
              <dt>{s.price}</dt>
              <dd>{eur(stats.price)}</dd>
              <small>{s.priceNote}</small>
            </div>
          </dl>
        </section>

        <section className="stat-panel">
          <h3>{s.types}</h3>
          <BarList rows={[...TYPES, 'other'].map((type) => ({ key: type, label: t.deck.types[type], value: stats.types.find((x) => x.type === type)?.count || 0 })).filter((r) => r.value)} />
        </section>

        <section className="stat-panel">
          <h3>{s.pips}</h3>
          <BarList icons rows={[...COLORS, 'C'].filter((k) => k !== 'C' || stats.pips.C).map((k) => ({ key: k, label: symbol(k), value: stats.pips[k] }))} />
        </section>

        <section className="stat-panel">
          <h3>{s.sources}</h3>
          <p className="stat-panel__hint">{s.sourcesHint}</p>
          <BarList icons rows={[...COLORS, 'C'].filter((k) => k !== 'C' || stats.sources.C).map((k) => ({ key: k, label: symbol(k), value: stats.sources[k] }))} />
        </section>

        <section className="stat-panel">
          <h3>{s.rarity}</h3>
          <BarList rows={RARITIES.map((r) => ({ key: r, label: t.cardModal.rarity[r], value: stats.rarities[r] }))} />
        </section>

        <section className="stat-panel">
          <h3>{s.expensive}</h3>
          <ol className="stat-prices">
            {stats.expensive.map((c) => (
              <li key={c.name}>
                <span>{c.name}</span>
                <strong>{eur(c.eur)}</strong>
              </li>
            ))}
          </ol>
        </section>

        {stats.opening && (
          <section className="stat-panel stat-panel--wide">
            <h3>{s.opening}</h3>
            <p className="stat-panel__hint">{s.openingNote(percent(keepable))}</p>
            <div className="stat-hand">
              {stats.opening.map((p, k) => (
                <div key={k} className="stat-hand__col" data-tip={s.handTip(k, percent(p))} tabIndex={0} aria-label={s.handTip(k, percent(p))}>
                  <span className="stat-hand__plot">
                    <span className="stat-hand__value" style={{ bottom: `calc(${(p / Math.max(...stats.opening)) * 100}% + 4px)` }}>
                      {percent(p)}
                    </span>
                    <span className={`stat-hand__bar${k >= 2 && k <= 4 ? ' is-keepable' : ''}`} style={{ height: `${(p / Math.max(...stats.opening)) * 100}%` }} />
                  </span>
                  <span className="stat-col__x">{k}</span>
                </div>
              ))}
            </div>
            <ul className="stat-legend">
              <li>
                <i className="stat-legend__swatch stat-legend__swatch--permanents" /> {s.keepable}
              </li>
              <li>
                <i className="stat-legend__swatch stat-legend__swatch--spells" /> {s.otherHands}
              </li>
              <li className="stat-legend__axis">{s.landsAxis}</li>
            </ul>
          </section>
        )}
      </div>
    </section>
  )
}
