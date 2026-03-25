'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

const PRIVACY_OPTIONS = [
  { value: 'public', label: '🌍 Public', desc: 'Anyone can see your profile and posts' },
  { value: 'friends', label: '👥 Friends Only', desc: 'Only friends can see your posts' },
  { value: 'private', label: '🔒 Private', desc: 'Nobody can see your profile except you' },
]

export default function SettingsPage() {
  const { data: session } = useSession()
  const [privacy, setPrivacy] = useState('public')
  const [original, setOriginal] = useState('public')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (!session?.user?.id) return
    fetch(`/api/users/${session.user.id}`)
      .then((r) => r.json())
      .then((data) => { setPrivacy(data.privacy || 'public'); setOriginal(data.privacy || 'public') })
  }, [session])

  const saveSettings = async () => {
    setSaving(true)
    await fetch(`/api/users/${session.user.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ privacy }),
    })
    setSaving(false)
    setOriginal(privacy)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <h2 style={{ marginBottom: '32px', fontSize: '1.6rem', fontWeight: 800 }}>
        <span style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Settings
        </span>
      </h2>

      <div className="glass-card" style={{ padding: '28px' }}>
        <div className="settings-section">
          <h3>Privacy Settings</h3>

          {PRIVACY_OPTIONS.map((opt) => (
            <div
              key={opt.value}
              className={`settings-option ${privacy === opt.value ? 'selected' : ''}`}
              onClick={() => setPrivacy(opt.value)}
            >
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{opt.label}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '2px' }}>{opt.desc}</div>
              </div>
              {privacy === opt.value && <span>✅</span>}
            </div>
          ))}

          {privacy !== original && (
            <button className="btn btn-primary" onClick={saveSettings} disabled={saving} style={{ marginTop: '16px' }}>
              {saving ? '⏳ Saving...' : '💾 Save Changes'}
            </button>
          )}

          {saved && (
            <div className="form-success" style={{ marginTop: '12px' }}>✅ Settings saved successfully!</div>
          )}
        </div>

        <div className="settings-section">
          <h3>Account Info</h3>
          <div style={{ background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ color: 'var(--text-muted)' }}>Name</span>
              <span style={{ fontWeight: 600 }}>{session?.user?.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Email</span>
              <span style={{ fontWeight: 600 }}>{session?.user?.email}</span>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h3>About SocialHub</h3>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.7 }}>
            <p>A real-time social networking platform built with Next.js, Socket.IO, and Prisma.</p>
            <p style={{ marginTop: '8px' }}>Features: Posts, Comments, Likes, Friend Requests, Real-time Notifications, Privacy Controls, and Multimedia Sharing.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
