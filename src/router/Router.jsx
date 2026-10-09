import { createContext, useContext, useEffect, useState } from 'react'

const RouterContext = createContext({ pathname: '/', navigate: () => {} })

export function Router({ children }) {
  const [pathname, setPathname] = useState(window.location.pathname)

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = (to) => {
    if (to === window.location.pathname) return
    window.history.pushState({}, '', to)
    setPathname(to)
  }

  return <RouterContext.Provider value={{ pathname, navigate }}>{children}</RouterContext.Provider>
}

export const useRouter = () => useContext(RouterContext)

export function Link({ to, onClick, children, ...props }) {
  const { navigate } = useRouter()

  const handleClick = (e) => {
    onClick?.(e)
    if (!to || to === '#' || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    navigate(to)
  }

  return (
    <a href={to || '#'} onClick={handleClick} {...props}>
      {children}
    </a>
  )
}

export function NavLink({ to, className, ...props }) {
  const { pathname } = useRouter()
  const isActive = Boolean(to) && to !== '#' && (pathname === to || pathname.startsWith(`${to}/`))
  const cls = typeof className === 'function' ? className({ isActive }) : className
  return <Link to={to} className={cls} {...props} />
}
