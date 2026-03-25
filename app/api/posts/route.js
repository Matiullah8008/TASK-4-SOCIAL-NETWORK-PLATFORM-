import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions)
    const { searchParams } = new URL(req.url)
    const cursor = searchParams.get('cursor')

    let friendIds = []
    if (session?.user?.id) {
      const userId = parseInt(session.user.id)
      const friends = await prisma.friendRequest.findMany({
        where: {
          status: 'ACCEPTED',
          OR: [{ senderId: userId }, { receiverId: userId }],
        },
      })
      friendIds = friends.map((f) =>
        f.senderId === userId ? f.receiverId : f.senderId
      )
      friendIds.push(userId)
    }

    const posts = await prisma.post.findMany({
      where: {
        OR: [
          { authorId: { in: friendIds } },
          { author: { privacy: 'public' } },
        ],
      },
      include: {
        author: { select: { id: true, name: true, avatar: true } },
        comments: {
          include: { author: { select: { id: true, name: true, avatar: true } } },
          orderBy: { createdAt: 'asc' },
        },
        likes: { select: { userId: true } },
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      ...(cursor ? { skip: 1, cursor: { id: parseInt(cursor) } } : {}),
    })

    return NextResponse.json(posts)
  } catch (err) {
    console.error('GET posts error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const { content, imageUrl } = body

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 })
    }

    const post = await prisma.post.create({
      data: {
        content,
        imageUrl: imageUrl || null,
        authorId: parseInt(session.user.id),
      },
      include: {
        author: { select: { id: true, name: true, avatar: true } },
        comments: [],
        likes: [],
        _count: { select: { likes: true, comments: true } },
      },
    })

    if (global.io) {
      global.io.emit('new_post', post)
    }

    return NextResponse.json(post, { status: 201 })
  } catch (err) {
    console.error('POST post error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
