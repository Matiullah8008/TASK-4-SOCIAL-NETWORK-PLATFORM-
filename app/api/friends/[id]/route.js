import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

// PATCH - accept or reject a friend request
export async function PATCH(req, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { status } = await req.json() // 'ACCEPTED' or 'REJECTED'
    const requestId = parseInt(params.id)

    const friendReq = await prisma.friendRequest.findUnique({ where: { id: requestId } })
    if (!friendReq || friendReq.receiverId !== parseInt(session.user.id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const updated = await prisma.friendRequest.update({
      where: { id: requestId },
      data: { status },
    })

    if (status === 'ACCEPTED') {
      const notif = await prisma.notification.create({
        data: {
          type: 'FRIEND_ACCEPTED',
          message: `${session.user.name} accepted your friend request`,
          userId: friendReq.senderId,
          fromId: parseInt(session.user.id),
        },
      })
      if (global.io) {
        global.io.to(`user_${friendReq.senderId}`).emit('notification', notif)
      }
    }

    return NextResponse.json(updated)
  } catch (err) {
    console.error('Friend PATCH error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

// DELETE - remove friend or cancel request
export async function DELETE(req, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const requestId = parseInt(params.id)
    await prisma.friendRequest.delete({ where: { id: requestId } })
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
