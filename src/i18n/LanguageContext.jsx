import { createContext, useContext, useEffect, useState } from 'react'
import { languages, translations as core } from './translations'
import extra from './extra'
import settings from './settings'
import goldfish from './goldfish'

// Complète récursivement `target` avec les clés qui lui manquent dans `fallback`.
const fill = (target, fallback) =>
  Object.fromEntries(
    Object.entries(fallback).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? fill(target?.[k] || {}, v) : target?.[k] ?? v]),
  )
const translations = { ...core, ...Object.fromEntries(Object.entries(extra).map(([code, texts]) => [code, fill(texts, core.en)])) }
const settingsFor = (code) => fill(settings[code], settings.en)
const goldfishFor = (code) => fill(goldfish[code], goldfish.en)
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
    <LanguageContext.Provider value={{ lang, setLang, t: { ...translations[lang], settings: settingsFor(lang), goldfish: goldfishFor(lang) }, locale: current.locale, current }}>
      {children}
    </LanguageContext.Provider>
  )
}

export const useLanguage = () => useContext(LanguageContext)
