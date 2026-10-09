import { createContext, useContext, useEffect, useState } from 'react'
import { languages, translations } from './translations'

const STORAGE_KEY = 'mtg-lang'
const LanguageContext = createContext(null)

const readStored = () => {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const stored = readStored()
    return translations[stored] ? stored : 'fr'
  })

  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* stockage indisponible */
    }
  }, [lang])

  const current = languages.find((l) => l.code === lang)

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang], locale: current.locale, current }}>
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = () => useContext(LanguageContext)
