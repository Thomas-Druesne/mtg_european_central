import { useEffect, useId, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import './Dropdown.css'

/**
 * Menu déroulant animé (le menu natif d'un <select> ne s'anime pas et ignore les couleurs du site).
 * options : [{ value, label }]. Clavier : flèches, Entrée / Espace pour choisir, Échap pour fermer.
 * `up` ouvre la liste vers le haut, `align="end"` l'aligne sur le bord droit du bouton. `children` remplace le texte du bouton.
 */
export default function Dropdown({ value, options, onChange, label, disabled = false, className = '', up = false, align = 'start', children }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef(null)
  const list = useRef(null)
  const id = useId()
  const current = options.find((o) => o.value === value)

  // Clic ailleurs : fermeture.
  useEffect(() => {
    if (!open) return
    const away = (e) => !root.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  // L'option active reste visible dans les longues listes.
  useEffect(() => {
    if (open) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const toggle = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen((o) => !o)
  }
  const pick = (o) => {
    setOpen(false)
    if (o.value !== value) onChange(o.value)
  }
  const onKeyDown = (e) => {
    if (e.key === 'Escape') setOpen(false)
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return toggle()
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault()
      pick(options[active])
    }
  }

  return (
    <div ref={root} className={`dd ${className}`} onKeyDown={onKeyDown}>
      <button
        type="button"
        className="dd__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        aria-label={label}
        title={label}
        disabled={disabled}
        onClick={toggle}
      >
        {children ?? current?.label}
        <ChevronDown size={14} className="dd__chevron" />
      </button>
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={label} inert={!open} className={`dd__list dd__list--${align}${up ? ' dd__list--up' : ''}${open ? ' is-open' : ''}`}>
        {options.map((o, i) => (
          <li
            key={o.value}
            id={`${id}-${i}`}
            role="option"
            aria-selected={o.value === value}
            className={`dd__option${i === active ? ' is-active' : ''}${o.value === value ? ' is-selected' : ''}`}
            onPointerEnter={() => setActive(i)}
            onClick={() => pick(o)}
          >
            {o.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
