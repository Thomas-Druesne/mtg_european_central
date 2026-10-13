import { useState } from 'react'
import ProfileCard from '../components/ProfileCard'
import { Link } from '../router/Router'
import { SettingsHub } from './SettingsPage'
import { useLanguage } from '../i18n/LanguageContext'
import './AccountPage.css'

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
    <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84Z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.6 10.6 0 0 0 12 1 11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
  </svg>
)

// Page Compte (profil et paramètres) ; avec `login`, l'interface de connexion / inscription (route /login).
// ponytail: connexion = interface seule, interface seule, aucun serveur de comptes pour l'instant :
// l'envoi affiche un message au lieu de créer un compte (à brancher sur l'authentification quand elle existera).
export default function AccountPage({ login = false }) {
  const { t } = useLanguage()
  const a = t.auth
  const [mode, setMode] = useState('signin')
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState(false)
  const signup = mode === 'signup'

  const choose = (m) => {
    setMode(m)
    setNotice(false)
  }
  const submit = (e) => {
    e.preventDefault()
    setNotice(true)
  }

  return (
    <section className={`auth-page${login ? ' auth-page--login' : ''}`}>
      {!login ? (
        <>
          <ProfileCard />
          <SettingsHub />
        </>
      ) : (
        <>
      <div className="auth-card">
        <div className="auth-tabs" role="tablist">
          {['signin', 'signup'].map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} className={mode === m ? 'is-active' : ''} onClick={() => choose(m)}>
              {a.tabs[m]}
            </button>
          ))}
        </div>

        <h1>{signup ? a.signupTitle : a.signinTitle}</h1>
        <p className="auth-card__intro">{a.intro}</p>

        <button type="button" className="auth-social" onClick={() => setNotice(true)}>
          <GoogleIcon /> {signup ? a.googleUp : a.googleIn}
        </button>

        <div className="auth-sep">
          <span>{a.orEmail}</span>
        </div>

        {/* key : le formulaire est remis à zéro en changeant d'onglet */}
        <form key={mode} className="auth-form" onSubmit={submit}>
          <label>
            <span>{signup ? a.email : a.login}</span>
            <input type={signup ? 'email' : 'text'} autoComplete={signup ? 'email' : 'username'} required />
          </label>

          {signup && (
            <label>
              <span>{a.nickname}</span>
              <input type="text" autoComplete="nickname" minLength={3} maxLength={24} required />
            </label>
          )}

          <label>
            <span className="auth-form__row">
              {a.password}
              {!signup && (
                <button type="button" className="auth-link" onClick={() => setNotice(true)}>
                  {a.forgot}
                </button>
              )}
            </span>
            <span className="auth-password">
              <input type={showPassword ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} minLength={signup ? 8 : undefined} required />
              <button type="button" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? a.hide : a.show}
              </button>
            </span>
          </label>

          {signup && (
            <label className="auth-terms">
              <input type="checkbox" required /> <span>{a.terms}</span>
            </label>
          )}

          <button type="submit" className="auth-submit">
            {signup ? a.signupButton : a.signinButton}
          </button>
        </form>

        {notice && (
          <p className="auth-notice" role="status">
            {a.notice}
          </p>
        )}
      </div>
          <Link to="/account" className="auth-temp">
            {t.settings.menu.tempSettings}
          </Link>
        </>
      )}
    </section>
  )
}
