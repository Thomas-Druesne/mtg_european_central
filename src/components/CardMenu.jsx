import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './CardMenu.css'

/**
 * Menu contextuel (clic droit). items : { key, label, shortcut?, danger? } ou 'sep'.
 * Se referme au clic ailleurs, à Échap, au défilement ; flèches haut/bas pour naviguer, Entrée pour choisir.
 */
export default function CardMenu({ x, y, items, onSelect, onClose }) {
  const root = useRef(null)
  const [pos, setPos] = useState({ left: x, top: y })

  // Reste entièrement visible : décalé vers la gauche / le haut si le menu sortirait de l'écran.
  useLayoutEffect(() => {
    const { width, height } = root.current.getBoundingClientRect()
    setPos({ left: Math.max(8, Math.min(x, window.innerWidth - width - 8)), top: Math.max(8, Math.min(y, window.innerHeight - height - 8)) })
    root.current.querySelector('button')?.focus()
  }, [x, y])

  useEffect(() => {
    const away = (e) => !root.current?.contains(e.target) && onClose()
    const key = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', onClose, true)
    window.addEventListener('resize', onClose)
    window.addEventListener('blur', onClose)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', onClose, true)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('blur', onClose)
    }
  }, [onClose])

  const onKeyDown = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const buttons = [...root.current.querySelectorAll('button')]
    const i = buttons.indexOf(document.activeElement)
    buttons[(i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length].focus()
  }

  return createPortal(
    <ul ref={root} className="card-menu" role="menu" style={pos} onKeyDown={onKeyDown} onContextMenu={(e) => e.preventDefault()}>
      {items.map((item, i) =>
        item === 'sep' ? (
          <li key={i} role="separator" />
        ) : (
          <li key={item.key} role="none">
            <button type="button" role="menuitem" className={item.danger ? 'is-danger' : ''} onClick={() => onSelect(item.key)}>
              {item.label}
              {item.shortcut && (
                <span className="card-menu__keys">
                  {item.shortcut.split('+').map((k) => (
                    <kbd key={k}>{k}</kbd>
                  ))}
                </span>
              )}
            </button>
          </li>
        ),
      )}
    </ul>,
    document.body,
  )
}
