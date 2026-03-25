'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useParams } from 'next/navigation'
import PostCard from '@/app/components/PostCard'

function AvatarCircle({ name, avatar, size = 'md' }) {
  const initials = name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?'
  if (avatar) return <img src={avatar} alt={name} className={`avatar avatar-${size}`} style={{ borderRadius: '50%' }} />
  return <div className={`avatar avatar-${size}`}>{initials}</div>
}

export default function ProfilePage() {
  const { data: session } = useSession()
  const params = useParams()
  const profileId = params.id
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [posts, setPosts] = useState([])
  const [friendAction, setFriendAction] = useState(null)
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({})
  const [saving, setSaving] = useState(false)

  const isOwn = session?.user?.id === profileId

  useEffect(() => {
    if (!profileId) return
    setLoading(true)
    fetch(`/api/users/${profileId}`)
      .then((r) => r.json())
      .then((data) => {
        setProfile(data)
        setPosts(data.posts || [])
        setFriendAction(data.friendshipStatus)
        setEditForm({ name: data.name, bio: data.bio || '', privacy: data.privacy || 'public' })
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [profileId])

  const sendFriendRequest = async () => {
    const res = await fetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receiverId: parseInt(profileId) }),
    })
    const data = await res.json()
    if (res.ok) setFriendAction(data)
  }

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    const res = await fetch(`/api/users/${profileId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editForm),
    })
    if (res.ok) {
      const updated = await res.json()
      setProfile((p) => ({ ...p, ...updated }))
      setEditing(false)
    }
    setSaving(false)
  }

  const friendButtonLabel = () => {
    if (!friendAction) return '👥 Add Friend'
    if (friendAction.status === 'PENDING') {
      return friendAction.senderId === parseInt(session?.user?.id) ? '⏳ Request Sent' : '👤 Respond'
    }
    if (friendAction.status === 'ACCEPTED') return '✅ Friends'
    return '👥 Add Friend'
  }

  if (loading) return <div className="loading-container"><div className="spinner" /></div>
  if (!profile) return <div className="empty-state"><h3>User not found</h3></div>

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      {/* Profile Header */}
      <div className="profile-header">
        <div className="profile-header-content">
          <AvatarCircle name={profile.name} avatar={profile.avatar} size="xl" />
          <div className="profile-info">
            <h1 className="profile-name">{profile.name}</h1>
            {profile.bio && <p className="profile-bio">{profile.bio}</p>}
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '12px' }}>
              <span className="privacy-badge">
                {profile.privacy === 'public' ? '🌍 Public' : profile.privacy === 'friends' ? '👥 Friends Only' : '🔒 Private'}
              </span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                Joined {new Date(profile.createdAt).toLocaleDateString()}
              </span>
            </div>
            <div className="profile-stats">
              <div className="profile-stat">
                <div className="profile-stat-number">{posts.length}</div>
                <div className="profile-stat-label">Posts</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '20px', position: 'relative' }}>
          {isOwn ? (
            <button className="btn btn-secondary" onClick={() => setEditing(true)}>✏️ Edit Profile</button>
          ) : (
            session && (
              <button
                className="btn btn-primary"
                onClick={sendFriendRequest}
                disabled={friendAction?.status === 'PENDING' || friendAction?.status === 'ACCEPTED'}
              >
                {friendButtonLabel()}
              </button>
            )
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editing && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditing(false)}>
          <div className="modal">
            <div className="modal-header">
              <span className="modal-title">Edit Profile</span>
              <button className="btn-icon" onClick={() => setEditing(false)}>✕</button>
            </div>
            <form onSubmit={saveProfile}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="input" value={editForm.name || ''} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Bio</label>
                <textarea className="input" rows={3} placeholder="Tell the world about yourself..." value={editForm.bio || ''} onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Avatar URL (optional)</label>
                <input className="input" placeholder="https://..." value={editForm.avatar || ''} onChange={(e) => setEditForm((f) => ({ ...f, avatar: e.target.value }))} />
              </div>
              <div className="form-group">
                <label className="form-label">Privacy</label>
                <select className="input" value={editForm.privacy || 'public'} onChange={(e) => setEditForm((f) => ({ ...f, privacy: e.target.value }))}>
                  <option value="public">🌍 Public</option>
                  <option value="friends">👥 Friends Only</option>
                  <option value="private">🔒 Private</option>
                </select>
              </div>
              <button className="btn btn-primary" type="submit" disabled={saving} style={{ width: '100%' }}>
                {saving ? '⏳ Saving...' : '💾 Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Posts */}
      <h3 style={{ margin: '24px 0 16px', fontWeight: 700 }}>
        {isOwn ? 'Your Posts' : `${profile.name}'s Posts`}
      </h3>

      {profile.restricted ? (
        <div className="empty-state glass-card" style={{ padding: '40px' }}>
          <div className="empty-state-icon">🔒</div>
          <h3>This profile is private</h3>
          <p>Send a friend request to see their posts.</p>
        </div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <h3>No posts yet</h3>
          <p>{isOwn ? 'Create your first post!' : 'Nothing to show yet.'}</p>
        </div>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            currentUserId={session?.user?.id}
            onDelete={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
          />
        ))
      )}
    </div>
  )
}
