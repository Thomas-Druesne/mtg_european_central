import './Avatar.css'

/** Photo de profil, ou l'initiale du nom quand il n'y en a pas. */
export default function Avatar({ image, name = '', className = '' }) {
  return (
    <span className={`avatar ${className}`} aria-hidden="true">
      {image ? <img src={image} alt="" /> : (name.trim()[0] || '?').toUpperCase()}
    </span>
  )
}
