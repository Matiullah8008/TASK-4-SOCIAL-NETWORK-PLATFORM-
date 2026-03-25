import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

export async function DELETE(req, { params }) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const postId = parseInt(params.id)
    const post = await prisma.post.findUnique({ where: { id: postId } })

    if (!post || post.authorId !== parseInt(session.user.id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await prisma.post.delete({ where: { id: postId } })

    if (global.io) {
      global.io.emit('delete_post', postId)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('DELETE post error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
