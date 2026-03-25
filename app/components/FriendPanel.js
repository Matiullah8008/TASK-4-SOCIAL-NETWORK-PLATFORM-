'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Users, X } from 'lucide-react'

function AvatarCircle({ name, avatar, size = 'sm' }) {
  const initials = name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?'
  if (avatar) return <img src={avatar} alt={name} className={`avatar avatar-${size}`} style={{ borderRadius: '50%' }} />
  return <div className={`avatar avatar-${size}`}>{initials}</div>
}

export default function FriendPanel({ open, onClose, onClearCount }) {
  const { data: session } = useSession()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    fetch('/api/friends/request')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setRequests(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [open])

  const respond = async (id, status) => {
    await fetch(`/api/friends/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setRequests((prev) => prev.filter((r) => r.id !== id))
    if (onClearCount) onClearCount()
  }

  return (
    <div className={`notif-panel ${open ? 'open' : ''}`} style={{ zIndex: 201 }}>
      <div className="notif-panel-header">
        <h2 style={{ fontSize: '1.2rem' }}>Friend Requests</h2>
        <button className="btn-icon" onClick={onClose} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
      </div>

      {loading ? (
        <div className="loading-container"><div className="spinner" /></div>
      ) : requests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Users size={48} strokeWidth={1} /></div>
          <h3>No pending requests</h3>
          <p>You're all caught up!</p>
        </div>
      ) : (
        requests.map((req) => (
          <div key={req.id} className="friend-request-item">
            <AvatarCircle name={req.sender.name} avatar={req.sender.avatar} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{req.sender.name}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>wants to connect</div>
            </div>
            <div className="actions">
              <button className="btn btn-primary btn-sm" onClick={() => respond(req.id, 'ACCEPTED')}>Accept</button>
              <button className="btn btn-secondary btn-sm" onClick={() => respond(req.id, 'REJECTED')}>Decline</button>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
