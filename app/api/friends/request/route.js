import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

// POST - send friend request
export async function POST(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { receiverId } = await req.json()
    const senderId = parseInt(session.user.id)
    const rId = parseInt(receiverId)

    if (senderId === rId) {
      return NextResponse.json({ error: 'Cannot friend yourself' }, { status: 400 })
    }

    const existing = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId, receiverId: rId },
          { senderId: rId, receiverId: senderId },
        ],
      },
    })
    if (existing) {
      return NextResponse.json({ error: 'Request already exists', request: existing }, { status: 400 })
    }

    const request = await prisma.friendRequest.create({
      data: { senderId, receiverId: rId },
    })

    const notif = await prisma.notification.create({
      data: {
        type: 'FRIEND_REQUEST',
        message: `${session.user.name} sent you a friend request`,
        userId: rId,
        fromId: senderId,
      },
    })

    if (global.io) {
      global.io.to(`user_${rId}`).emit('notification', notif)
      global.io.to(`user_${rId}`).emit('friend_request', request)
    }

    return NextResponse.json(request, { status: 201 })
  } catch (err) {
    console.error('Friend request error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// GET - get pending friend requests for current user
export async function GET(req) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const requests = await prisma.friendRequest.findMany({
      where: { receiverId: parseInt(session.user.id), status: 'PENDING' },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
      },
    })

    return NextResponse.json(requests)
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
