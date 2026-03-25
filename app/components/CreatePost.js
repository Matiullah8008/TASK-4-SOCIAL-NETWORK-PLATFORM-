'use client'

import { useState, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { Image as ImageIcon, X, UploadCloud, Rocket, Loader2 } from 'lucide-react'

function AvatarCircle({ name, avatar, size = 'md' }) {
  const initials = name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?'
  if (avatar) return <img src={avatar} alt={name} className={`avatar avatar-${size}`} style={{ borderRadius: '50%' }} />
  return <div className={`avatar avatar-${size}`}>{initials}</div>
}

export default function CreatePost({ onPostCreated }) {
  const { data: session } = useSession()
  const [open, setOpen] = useState(false)
  const [content, setContent] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef()

  const handleFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!content.trim()) { setError('Please write something!'); return }
    setError('')
    setLoading(true)

    let imageUrl = null
    if (imageFile) {
      const fd = new FormData()
      fd.append('file', imageFile)
      const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd })
      if (uploadRes.ok) {
        const data = await uploadRes.json()
        imageUrl = data.url
      }
    }

    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, imageUrl }),
    })

    if (res.ok) {
      const post = await res.json()
      if (onPostCreated) onPostCreated(post)
      setContent('')
      setImageFile(null)
      setImagePreview(null)
      setOpen(false)
    } else {
      setError('Failed to create post')
    }
    setLoading(false)
  }

  return (
    <>
      <div className="create-post-card">
        <div className="create-post-trigger">
          <AvatarCircle name={session?.user?.name} avatar={session?.user?.image} size="md" />
          <div className="create-post-placeholder" onClick={() => setOpen(true)}>
            What&apos;s on your mind, {session?.user?.name?.split(' ')[0]}?
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}>
            <ImageIcon size={16} /> Photo
          </button>
        </div>
      </div>

      {open && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="modal">
            <div className="modal-header">
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                <AvatarCircle name={session?.user?.name} avatar={session?.user?.image} size="md" />
                <div>
                  <div style={{ fontWeight: 700 }}>{session?.user?.name}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>Sharing publicly</div>
                </div>
              </div>
              <button className="btn-icon" onClick={() => setOpen(false)} style={{ color: 'var(--text-muted)' }}><X size={20} /></button>
            </div>

            <form onSubmit={handleSubmit}>
              <textarea
                className="input"
                rows={5}
                placeholder="What's on your mind?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                style={{ marginBottom: '16px', fontSize: '1rem' }}
                autoFocus
              />

              {imagePreview ? (
                <div style={{ position: 'relative', marginBottom: '16px' }}>
                  <img src={imagePreview} alt="Preview" style={{ width: '100%', borderRadius: '12px', maxHeight: '250px', objectFit: 'cover' }} />
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    style={{ position: 'absolute', top: '8px', right: '8px' }}
                    onClick={() => { setImageFile(null); setImagePreview(null) }}
                  >Remove</button>
                </div>
              ) : (
                <div
                  className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                  style={{ marginBottom: '16px' }}
                >
                  <div className="drop-zone-icon"><UploadCloud size={32} /></div>
                  <div className="drop-zone-text">Click or drag & drop an image</div>
                  <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleFile(e.target.files[0])} />
                </div>
              )}

              {error && <div className="form-error" style={{ marginBottom: '12px' }}>{error}</div>}

              <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
                {loading ? <><Loader2 size={18} className="spin" /> Posting...</> : <><Rocket size={18} /> Post</>}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
