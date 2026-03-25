'use client'

import { useState, useEffect } from 'react'
import { Bell, Heart, MessageSquare, Users, Handshake, Megaphone, X } from 'lucide-react'

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export default function NotificationPanel({ open, onClose, onClearCount }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    fetch('/api/notifications')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setNotifications(data)
        setLoading(false)
      })
      .catch(() => setLoading(false))

    // Mark all as read
    fetch('/api/notifications', { method: 'PATCH' }).then(() => {
      if (onClearCount) onClearCount()
    })
  }, [open])

  const iconMap = {
    LIKE: <Heart size={16} className="text-accent" />,
    COMMENT: <MessageSquare size={16} className="text-accent2" />,
    FRIEND_REQUEST: <Users size={16} className="text-warning" />,
    FRIEND_ACCEPTED: <Handshake size={16} className="text-success" />,
  }

  return (
    <div className={`notif-panel ${open ? 'open' : ''}`} style={{ zIndex: 201 }}>
      <div className="notif-panel-header">
        <h2 style={{ fontSize: '1.2rem' }}>Notifications</h2>
        <button className="btn-icon" onClick={onClose} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
      </div>

      {loading ? (
        <div className="loading-container"><div className="spinner" /></div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Bell size={48} strokeWidth={1} /></div>
          <h3>All caught up!</h3>
          <p>No notifications yet.</p>
        </div>
      ) : (
        notifications.map((n) => (
          <div key={n.id} className={`notif-item ${!n.read ? 'unread' : ''}`}>
            <span className="notif-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{iconMap[n.type] || <Megaphone size={16} />}</span>
            <div>
              <div className="notif-message">{n.message}</div>
              <div className="notif-time">{timeAgo(n.createdAt)}</div>
            </div>
          </div>
        ))
      )}
    </div>
  )
}
