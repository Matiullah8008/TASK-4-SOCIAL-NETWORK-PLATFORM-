'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Heart, MessageSquare, Trash2, Send, Loader2 } from 'lucide-react'

function timeAgo(date) {
  const s = Math.floor((Date.now() - new Date(date)) / 1000)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

function AvatarCircle({ name, avatar, size = 'md' }) {
  const initials = name ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) : '?'
  if (avatar) return <img src={avatar} alt={name} className={`avatar avatar-${size}`} style={{ borderRadius: '50%' }} />
  return <div className={`avatar avatar-${size}`}>{initials}</div>
}

export default function PostCard({ post, onDelete, currentUserId }) {
  const { data: session } = useSession()
  const [liked, setLiked] = useState(post.likes?.some((l) => l.userId === parseInt(currentUserId || session?.user?.id)))
  const [likeCount, setLikeCount] = useState(post._count?.likes ?? post.likes?.length ?? 0)
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState(post.comments || [])
  const [newComment, setNewComment] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const uid = parseInt(currentUserId || session?.user?.id)

  // Allow parent (feed) to update like counts via Socket.IO
  if (typeof window !== 'undefined') {
    // handled by feed page via socket
  }

  const handleLike = async () => {
    const prevLiked = liked
    const prevCount = likeCount
    setLiked(!liked)
    setLikeCount(liked ? likeCount - 1 : likeCount + 1)

    const res = await fetch(`/api/posts/${post.id}/like`, { method: 'POST' })
    if (!res.ok) {
      setLiked(prevLiked)
      setLikeCount(prevCount)
    }
  }

  const handleComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setSubmittingComment(true)
    const res = await fetch(`/api/posts/${post.id}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newComment }),
    })
    if (res.ok) {
      const comment = await res.json()
      setComments((prev) => [...prev, comment])
      setNewComment('')
    }
    setSubmittingComment(false)
  }

  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return
    setDeleting(true)
    const res = await fetch(`/api/posts/${post.id}`, { method: 'DELETE' })
    if (res.ok && onDelete) onDelete(post.id)
    setDeleting(false)
  }

  return (
    <div className="post-card" id={`post-${post.id}`}>
      <div className="post-header">
        <a href={`/profile/${post.author?.id}`}>
          <AvatarCircle name={post.author?.name} avatar={post.author?.avatar} size="md" />
        </a>
        <div className="post-header-info">
          <a href={`/profile/${post.author?.id}`} style={{ display: 'block' }}>
            <div className="post-author">{post.author?.name}</div>
          </a>
          <div className="post-time">{timeAgo(post.createdAt)}</div>
        </div>
        {post.author?.id === uid && (
          <button className="btn-icon" onClick={handleDelete} disabled={deleting} title="Delete post">
            {deleting ? <Loader2 size={18} className="spin" /> : <Trash2 size={18} />}
          </button>
        )}
      </div>

      <p className="post-content">{post.content}</p>

      {post.imageUrl && (
        <img src={post.imageUrl} alt="Post media" className="post-image" />
      )}

      <div className="post-actions">
        <button className={`post-action-btn ${liked ? 'liked' : ''}`} onClick={handleLike}>
          <Heart size={18} fill={liked ? 'currentColor' : 'none'} /> {likeCount > 0 && likeCount}
        </button>
        <button className="post-action-btn" onClick={() => setShowComments(!showComments)}>
          <MessageSquare size={18} /> {comments.length > 0 && comments.length}
        </button>
      </div>

      {showComments && (
        <div className="comments-section">
          {comments.map((c) => (
            <div key={c.id} className="comment">
              <AvatarCircle name={c.author?.name} avatar={c.author?.avatar} size="sm" />
              <div className="comment-bubble">
                <div className="comment-author">{c.author?.name}</div>
                <div className="comment-text">{c.content}</div>
                <div className="comment-time">{timeAgo(c.createdAt)}</div>
              </div>
            </div>
          ))}
          <form onSubmit={handleComment} className="comment-input-row">
            <AvatarCircle name={session?.user?.name} avatar={session?.user?.image} size="sm" />
            <input
              className="input comment-input"
              placeholder="Write a comment..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              style={{ fontSize: '0.875rem', padding: '8px 14px' }}
            />
            <button className="btn btn-primary btn-sm" type="submit" disabled={submittingComment} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {submittingComment ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
