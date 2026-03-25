import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

export async function GET(req, { params }) {
  try {
    const session = await getServerSession(authOptions)
    const profileId = parseInt(params.id)
    const viewerId = session?.user?.id ? parseInt(session.user.id) : null

    const user = await prisma.user.findUnique({
      where: { id: profileId },
      select: {
        id: true, name: true, email: true, avatar: true,
        bio: true, privacy: true, createdAt: true,
      },
    })

    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    // Privacy check
    if (user.privacy !== 'public' && viewerId !== profileId) {
      if (user.privacy === 'private') {
        return NextResponse.json({ ...user, restricted: true, posts: [] })
      }

      // friends-only: check friendship
      const friendship = await prisma.friendRequest.findFirst({
        where: {
          status: 'ACCEPTED',
          OR: [
            { senderId: viewerId, receiverId: profileId },
            { senderId: profileId, receiverId: viewerId },
          ],
        },
      })

      if (!friendship) {
        return NextResponse.json({ ...user, restricted: true, posts: [] })
      }
    }

    const posts = await prisma.post.findMany({
      where: { authorId: profileId },
      include: {
        author: { select: { id: true, name: true, avatar: true } },
        comments: {
          include: { author: { select: { id: true, name: true, avatar: true } } },
        },
        likes: { select: { userId: true } },
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Get friendship status
    let friendshipStatus = null
    if (viewerId && viewerId !== profileId) {
      const req = await prisma.friendRequest.findFirst({
        where: {
          OR: [
            { senderId: viewerId, receiverId: profileId },
            { senderId: profileId, receiverId: viewerId },
          ],
        },
      })
      friendshipStatus = req || null
    }

    return NextResponse.json({ ...user, posts, friendshipStatus })
  } catch (err) {
    console.error('User GET error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function PATCH(req, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id || parseInt(session.user.id) !== parseInt(params.id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { name, bio, avatar, privacy } = await req.json()
    const updated = await prisma.user.update({
      where: { id: parseInt(params.id) },
      data: { name, bio, avatar, privacy },
      select: { id: true, name: true, email: true, avatar: true, bio: true, privacy: true },
    })
    return NextResponse.json(updated)
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
