'use client'

import { useSession, signOut } from 'next-auth/react'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import { Home, User, Bell, Users, Settings, LogOut, Search } from 'lucide-react'
import { SocketProvider, useSocket } from './SocketProvider'
import NotificationPanel from './NotificationPanel'
import FriendPanel from './FriendPanel'

function AvatarCircle({ name, avatar, size = 'md' }) {
  const initials = name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?'
  if (avatar) {
    return <img src={avatar} alt={name} className={`avatar avatar-${size}`} style={{ borderRadius: '50%' }} />
  }
  return <div className={`avatar avatar-${size}`}>{initials}</div>
}

function NavContent() {
  const { data: session } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const socket = useSocket()
  const [notifOpen, setNotifOpen] = useState(false)
  const [friendOpen, setFriendOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [pendingCount, setPendingCount] = useState(0)
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [showSearch, setShowSearch] = useState(false)

  useEffect(() => {
    if (!session) return
    fetch('/api/notifications').then((r) => r.json()).then((data) => {
      if (Array.isArray(data)) setUnreadCount(data.filter((n) => !n.read).length)
    })
    fetch('/api/friends/request').then((r) => r.json()).then((data) => {
      if (Array.isArray(data)) setPendingCount(data.length)
    })
  }, [session])

  useEffect(() => {
    if (!socket) return
    const handler = () => setUnreadCount((c) => c + 1)
    const reqHandler = () => setPendingCount((c) => c + 1)
    socket.on('notification', handler)
    socket.on('friend_request', reqHandler)
    return () => { socket.off('notification', handler); socket.off('friend_request', reqHandler) }
  }, [socket])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (search.length > 0) {
        fetch(`/api/users/search?q=${encodeURIComponent(search)}`)
          .then((r) => r.json())
          .then((d) => { if (Array.isArray(d)) setSearchResults(d) })
      } else {
        setSearchResults([])
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  if (!session) return null

  const nav = (href) => { router.push(href); setShowSearch(false) }

  return (
    <>
      <div className="sidebar">
        <div className="sidebar-logo">
          <h1>SocialHub</h1>
          <span>Connect · Share · Discover</span>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', marginBottom: '8px' }}>
          <span className="search-icon" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', zIndex: 1 }}>
            <Search size={18} />
          </span>
          <input
            className="input search-input"
            placeholder="Search people..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setShowSearch(true) }}
            onBlur={() => setTimeout(() => setShowSearch(false), 200)}
            style={{ paddingLeft: '40px', fontSize: '0.875rem' }}
          />
          {showSearch && searchResults.length > 0 && (
            <div className="search-results">
              {searchResults.map((u) => (
                <div key={u.id} className="search-result-item" onMouseDown={() => nav(`/profile/${u.id}`)}>
                  <AvatarCircle name={u.name} avatar={u.avatar} size="sm" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{u.name}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{u.email}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <button className={`nav-item ${pathname === '/' ? 'active' : ''}`} onClick={() => nav('/')}>
          <span className="nav-icon"><Home size={20} /></span> Home
        </button>
        <button className={`nav-item ${pathname?.startsWith('/profile') ? 'active' : ''}`} onClick={() => nav(`/profile/${session.user.id}`)}>
          <span className="nav-icon"><User size={20} /></span> My Profile
        </button>
        <button className="nav-item" onClick={() => { setNotifOpen(true); setFriendOpen(false) }}>
          <span className="nav-icon"><Bell size={20} /></span> Notifications
          {unreadCount > 0 && <span className="badge nav-badge">{unreadCount}</span>}
        </button>
        <button className="nav-item" onClick={() => { setFriendOpen(true); setNotifOpen(false) }}>
          <span className="nav-icon"><Users size={20} /></span> Friend Requests
          {pendingCount > 0 && <span className="badge nav-badge">{pendingCount}</span>}
        </button>
        <button className={`nav-item ${pathname === '/settings' ? 'active' : ''}`} onClick={() => nav('/settings')}>
          <span className="nav-icon"><Settings size={20} /></span> Settings
        </button>

        <div style={{ flex: 1 }} />

        <div className="sidebar-user" onClick={() => nav(`/profile/${session.user.id}`)}>
          <AvatarCircle name={session.user.name} avatar={session.user.image} size="sm" />
          <div className="sidebar-user-info">
            <div className="name">{session.user.name}</div>
            <div className="email">{session.user.email}</div>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); signOut({ callbackUrl: '/login' }) }}
            className="btn-icon"
            title="Sign out"
            style={{ marginLeft: 'auto' }}
          ><LogOut size={18} /></button>
        </div>
      </div>

      <NotificationPanel open={notifOpen} onClose={() => setNotifOpen(false)} onClearCount={() => setUnreadCount(0)} />
      <FriendPanel open={friendOpen} onClose={() => setFriendOpen(false)} onClearCount={() => setPendingCount(0)} />

      {(notifOpen || friendOpen) && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 150, background: 'rgba(0,0,0,0.4)' }}
          onClick={() => { setNotifOpen(false); setFriendOpen(false) }}
        />
      )}
    </>
  )
}

export default function AppShell({ children }) {
  const { data: session } = useSession()
  const pathname = usePathname()
  const isLoginPage = pathname === '/login'

  if (isLoginPage || !session) {
    return <>{children}</>
  }

  return (
    <SocketProvider>
      <div className="app-layout">
        <NavContent />
        <main className="main-content">
          {children}
        </main>
      </div>
    </SocketProvider>
  )
}
