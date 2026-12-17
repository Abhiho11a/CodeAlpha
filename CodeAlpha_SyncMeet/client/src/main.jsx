import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  Link,
} from 'react-router-dom'
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query'
import { api } from './services/api'
import { Session } from './context/Session'
import Account from './features/auth/Account'
import { Start } from './features/meetings/Start'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import Call from './pages/Call'
import { Video } from 'lucide-react'
import './style.css'
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})
async function currentAccount() {
  try {
    return await api('/auth/me')
  } catch (e) {
    if (e.status === 401) return null
    throw e
  }
}
function clearSession() {
  client.clear()
  window.location.replace('/')
}
function App() {
  const [logout, setLogout] = useState('idle')
  const channel = useRef(null)
  const {
    data: user,
    isPending,
    refetch,
    error,
    isFetching,
  } = useQuery({
    queryKey: ['user'],
    queryFn: currentAccount,
    refetchOnWindowFocus: true,
  })
  useEffect(() => {
    const bus =
      typeof BroadcastChannel === 'function'
        ? new BroadcastChannel('syncmeet-session')
        : null
    channel.current = bus
    if (bus)
      bus.onmessage = (e) => {
        if (e.data === 'logout') clearSession()
      }
    const restore = (e) => {
      if (e.persisted) refetch()
    }
    window.addEventListener('pageshow', restore)
    return () => {
      bus?.close()
      window.removeEventListener('pageshow', restore)
    }
  }, [refetch])
  useEffect(() => {
    if (!user?.expires) return
    const timer = setTimeout(
      () => refetch(),
      Math.max(0, user.expires - Date.now() + 100),
    )
    return () => clearTimeout(timer)
  }, [user, refetch])
  async function signOut() {
    setLogout('pending')
    try {
      await api('/auth/logout', {})
    } catch (e) {
      if (e.status !== 401) {
        setLogout('failed')
        return
      }
    }
    channel.current?.postMessage('logout')
    clearSession()
  }
  const location = useLocation()
  if (logout === 'pending') return <main role="status">Signing out…</main>
  if (logout === 'failed')
    return (
      <main className="card narrow">
        <p role="alert">
          Could not sign out. Your session may still be active.
        </p>
        <button onClick={signOut}>Retry sign out</button>
      </main>
    )
  if (isPending) return <p>Loading…</p>
  if (error)
    return (
      <main className="card narrow">
        <p role="alert">
          Unable to check your session. Check your connection and retry.
        </p>
        <button disabled={isFetching} onClick={() => refetch()}>
          Retry
        </button>
      </main>
    )
  const protect = (page) =>
    user ? (
      page
    ) : (
      <Navigate replace to="/login" state={{ next: location.pathname }} />
    )
  return (
    <Session.Provider value={{ user, refresh: refetch }}>
      <header>
        <Link className="brand" to={user ? '/dashboard' : '/'}>
          <Video fill="currentColor" /> SyncMeet
        </Link>
        <nav>
          {user ? (
            <>
              <Link to="/history">History</Link>
              <Link to="/profile">{user.name}</Link>
              <button className="plain" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link className="btn" to="/register">
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Landing />} />
          {['register', 'login', 'profile'].map((mode) => (
            <Route
              key={mode}
              path={'/' + mode}
              element={
                mode === 'profile' ? (
                  protect(<Account mode={mode} />)
                ) : (
                  <Account key={mode} mode={mode} />
                )
              }
            />
          ))}
          <Route path="/dashboard" element={protect(<Dashboard />)} />
          <Route path="/history" element={protect(<Dashboard history />)} />
          <Route path="/create" element={protect(<Start />)} />
          <Route path="/join" element={protect(<Start join />)} />
          <Route path="/meet/:code" element={protect(<Call />)} />
          <Route
            path="*"
            element={<Link to="/">Page not found · Go home</Link>}
          />
        </Routes>
      </main>
    </Session.Provider>
  )
}
createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={client}>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </QueryClientProvider>,
)
