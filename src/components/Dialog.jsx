import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import './CardModal.css'

// Fenêtre native réutilisée par les deux formulaires (ouverture/fermeture animées comme la fenêtre de carte).
export default function Dialog({ title, onClose, children, closeLabel, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const close = () => ref.current?.close()
  return (
    <dialog ref={ref} className="card-modal" onClose={(e) => e.target === e.currentTarget && setTimeout(onClose, 200)} onClick={(e) => e.target === e.currentTarget && close()}>
      <div className={`decks-dialog${wide ? ' decks-dialog--wide' : ''}`}>
        <header className="card-modal__head">
          <h2>{title}</h2>
          <button type="button" className="card-modal__close" onClick={close} aria-label={closeLabel}>
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
