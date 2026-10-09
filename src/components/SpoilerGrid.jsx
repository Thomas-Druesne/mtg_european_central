import { useState } from 'react'
import SpoilerCard from './SpoilerCard'
import CardModal from './CardModal'
import './SpoilerGrid.css'

// `browse` : liste parcourue avec les flèches de la fenêtre (par défaut, les cartes affichées).
// Elle est figée à l'ouverture : retirer une carte de sa collection ne fait pas sauter la fenêtre sur une autre.
export default function SpoilerGrid({ cards, browse = cards, showSet = false }) {
  const [open, setOpen] = useState(null)

  return (
    <>
      <div className="spoiler-grid">
        {cards.map((card) => (
          <SpoilerCard key={card.id} card={card} showSet={showSet} onOpen={() => setOpen({ list: browse, index: browse.indexOf(card) })} />
        ))}
      </div>
      {open && <CardModal cards={open.list} index={open.index} onChange={(index) => setOpen({ ...open, index })} onClose={() => setOpen(null)} />}
    </>
  )
}
