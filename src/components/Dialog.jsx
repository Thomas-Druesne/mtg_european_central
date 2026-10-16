import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import './CardModal.css'

/**
 * Fenêtre native réutilisée par les formulaires (ouverture/fermeture animées comme la fenêtre de carte).
 * Fermer par la croix, un clic en dehors ou Échap = enregistrer ce qui a été modifié, si le formulaire est valide
 * (`saveOnDismiss`) ou si `beforeDismiss()` s'en charge et renvoie false pour garder la fenêtre ouverte.
 * Les boutons « Annuler » ferment directement (dialog.close()) et ne sauvegardent rien.
 */
export default function Dialog({ title, onClose, children, closeLabel, wide = false, saveOnDismiss = false, beforeDismiss }) {
  const ref = useRef(null)
  const touched = useRef(false) // l'utilisateur a modifié ou cliqué quelque chose dans la fenêtre
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const close = () => ref.current?.close()
  const dismiss = () => {
    if (touched.current) {
      if (beforeDismiss?.() === false) return
      const form = saveOnDismiss && ref.current?.querySelector('form')
      // Formulaire valide : on l'envoie ; c'est son enregistrement qui ferme la fenêtre (ou affiche l'erreur).
      if (form && form.checkValidity()) return form.requestSubmit()
    }
    close()
  }
  return (
    <dialog
      ref={ref}
      className="card-modal"
      onClose={(e) => e.target === e.currentTarget && setTimeout(onClose, 200)}
      onCancel={(e) => {
        if (!saveOnDismiss && !beforeDismiss) return
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => e.target === e.currentTarget && dismiss()}
    >
      <div className={`decks-dialog${wide ? ' decks-dialog--wide' : ''}`}>
        <header className="card-modal__head">
          <h2>{title}</h2>
          <button type="button" className="card-modal__close" onClick={dismiss} aria-label={closeLabel}>
            <X size={20} />
          </button>
        </header>
        <div onInputCapture={() => (touched.current = true)} onClickCapture={() => (touched.current = true)}>
          {children}
        </div>
      </div>
    </dialog>
  )
}
