import './Collapse.css'

/** Zone repliable : la hauteur s'anime (grille 0fr → 1fr) et le contenu se fond ; fermée, elle reste dans la page mais inerte. */
export default function Collapse({ open, children }) {
  return (
    <div className={`collapse${open ? ' is-open' : ''}`} inert={!open}>
      <div>{children}</div>
    </div>
  )
}
