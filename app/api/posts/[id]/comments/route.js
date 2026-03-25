import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

export async function GET(req, { params }) {
  try {
    const comments = await prisma.comment.findMany({
      where: { postId: parseInt(params.id) },
      include: { author: { select: { id: true, name: true, avatar: true } } },
      orderBy: { createdAt: 'asc' },
    })
    return NextResponse.json(comments)
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function POST(req, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { content } = await req.json()
    if (!content?.trim()) {
      return NextResponse.json({ error: 'Content required' }, { status: 400 })
    }

    const postId = parseInt(params.id)
    const authorId = parseInt(session.user.id)

    const comment = await prisma.comment.create({
      data: { content, authorId, postId },
      include: { author: { select: { id: true, name: true, avatar: true } } },
    })

    // Notify post owner
    const post = await prisma.post.findUnique({ where: { id: postId } })
    if (post && post.authorId !== authorId) {
      const notif = await prisma.notification.create({
        data: {
          type: 'COMMENT',
          message: `${session.user.name} commented on your post`,
          userId: post.authorId,
          fromId: authorId,
          postId,
        },
      })
      if (global.io) {
        global.io.to(`user_${post.authorId}`).emit('notification', notif)
      }
    }

    if (global.io) {
      global.io.emit('new_comment', { postId, comment })
    }

    return NextResponse.json(comment, { status: 201 })
  } catch (err) {
    console.error('Comment error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
