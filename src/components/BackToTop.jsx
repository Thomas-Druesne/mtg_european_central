import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { useLanguage } from '../i18n/LanguageContext'
import './BackToTop.css'

// Bouton flottant « haut de page », présent sur toutes les pages, visible dès qu'on a défilé d'un écran.
export default function BackToTop() {
  const { t } = useLanguage()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      className={`back-to-top ${visible ? 'back-to-top--visible' : ''}`}
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={t.footer.backToTop}
      title={t.footer.backToTop}
      tabIndex={visible ? 0 : -1}
    >
      <ArrowUp size={20} />
    </button>
  )
}
