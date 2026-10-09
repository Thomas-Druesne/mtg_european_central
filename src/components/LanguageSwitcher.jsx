import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Flag from './Flag'
import { languages } from '../i18n/translations'
import { useLanguage } from '../i18n/LanguageContext'
import './LanguageSwitcher.css'

export default function LanguageSwitcher() {
  const { lang, setLang, current, t } = useLanguage()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const choose = (code) => {
    setLang(code)
    setOpen(false)
  }

  return (
    <div className="lang" ref={ref}>
      <button
        className="lang__toggle"
        onClick={() => setOpen(!open)}
        aria-label={t.language}
        aria-expanded={open}
      >
        <Flag code={current.flag} className="lang__flag" />
        <ChevronDown size={14} />
      </button>

      {open && (
        <ul className="lang__menu" role="listbox">
          {languages.map(({ code, label, flag }) => (
            <li key={code}>
              <button
                className={`lang__option ${code === lang ? 'lang__option--active' : ''}`}
                onClick={() => choose(code)}
                role="option"
                aria-selected={code === lang}
              >
                <Flag code={flag} className="lang__flag" />
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
