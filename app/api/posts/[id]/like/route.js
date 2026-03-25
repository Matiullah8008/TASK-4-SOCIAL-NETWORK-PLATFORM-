import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

export async function POST(req, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const postId = parseInt(params.id)
    const userId = parseInt(session.user.id)

    const existing = await prisma.like.findUnique({
      where: { userId_postId: { userId, postId } },
    })

    let liked = false
    if (existing) {
      await prisma.like.delete({ where: { userId_postId: { userId, postId } } })
    } else {
      await prisma.like.create({ data: { userId, postId } })
      liked = true

      // Notify post owner
      const post = await prisma.post.findUnique({ where: { id: postId } })
      if (post && post.authorId !== userId) {
        const notif = await prisma.notification.create({
          data: {
            type: 'LIKE',
            message: `${session.user.name} liked your post`,
            userId: post.authorId,
            fromId: userId,
            postId,
          },
        })
        if (global.io) {
          global.io.to(`user_${post.authorId}`).emit('notification', notif)
        }
      }
    }

    const likeCount = await prisma.like.count({ where: { postId } })

    if (global.io) {
      global.io.emit('like_update', { postId, likeCount, userId, liked })
    }

    return NextResponse.json({ liked, likeCount })
  } catch (err) {
    console.error('Like error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
