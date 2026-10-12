import { useState } from 'react'
import SpoilerCard from './SpoilerCard'
import CardModal from './CardModal'
import './SpoilerGrid.css'

// `browse` : liste parcourue avec les flèches de la fenêtre (par défaut, les cartes affichées).
// Elle est figée à l'ouverture : retirer une carte de sa collection ne fait pas sauter la fenêtre sur une autre.
// `selecting` : mode sélection multiple (`selected` : Set d'ids, `onToggle(card)` à chaque clic au lieu d'ouvrir la fenêtre).
export default function SpoilerGrid({ cards, browse = cards, showSet = false, selecting = false, selected, onToggle }) {
  const [open, setOpen] = useState(null)

  return (
    <>
      <div className="spoiler-grid">
        {cards.map((card) => (
          <SpoilerCard key={card.id} card={card} showSet={showSet} selected={selecting ? selected.has(card.id) : undefined} onOpen={() => (selecting ? onToggle(card) : setOpen({ list: browse, index: browse.indexOf(card) }))} />
        ))}
      </div>
      {open && <CardModal cards={open.list} index={open.index} onChange={(index) => setOpen({ ...open, index })} onClose={() => setOpen(null)} />}
    </>
  )
}
