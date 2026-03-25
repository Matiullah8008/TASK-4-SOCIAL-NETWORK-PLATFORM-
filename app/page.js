'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useSocket } from './components/SocketProvider'
import PostCard from './components/PostCard'
import CreatePost from './components/CreatePost'

export default function HomePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const socket = useSocket()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  useEffect(() => {
    if (!session) return
    setLoading(true)
    fetch('/api/posts')
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setPosts(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [session])

  useEffect(() => {
    if (!socket) return

    const handleNewPost = (post) => {
      setPosts((prev) => [post, ...prev])
    }

    const handleDeletePost = (postId) => {
      setPosts((prev) => prev.filter((p) => p.id !== postId))
    }

    const handleLikeUpdate = ({ postId, likeCount, userId, liked }) => {
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId) return p
          const newLikes = liked
            ? [...(p.likes || []), { userId }]
            : (p.likes || []).filter((l) => l.userId !== userId)
          return { ...p, likes: newLikes, _count: { ...p._count, likes: likeCount } }
        })
      )
    }

    const handleNewComment = ({ postId, comment }) => {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: [...(p.comments || []), comment] } : p
        )
      )
    }

    socket.on('new_post', handleNewPost)
    socket.on('delete_post', handleDeletePost)
    socket.on('like_update', handleLikeUpdate)
    socket.on('new_comment', handleNewComment)

    return () => {
      socket.off('new_post', handleNewPost)
      socket.off('delete_post', handleDeletePost)
      socket.off('like_update', handleLikeUpdate)
      socket.off('new_comment', handleNewComment)
    }
  }, [socket])

  if (status === 'loading') {
    return <div className="loading-container"><div className="spinner" /></div>
  }
  if (!session) return null

  return (
    <div className="feed-layout">
      <h2 style={{ marginBottom: '24px', fontSize: '1.6rem', fontWeight: 800 }}>
        <span style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent2))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Your Feed
        </span>
      </h2>

      <CreatePost onPostCreated={(post) => setPosts((prev) => [post, ...prev])} />

      {loading ? (
        <div className="loading-container"><div className="spinner" /></div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>
          <h3>Your feed is empty</h3>
          <p>Connect with friends or create your first post!</p>
        </div>
      ) : (
        posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            currentUserId={session.user.id}
            onDelete={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
          />
        ))
      )}
    </div>
  )
}
