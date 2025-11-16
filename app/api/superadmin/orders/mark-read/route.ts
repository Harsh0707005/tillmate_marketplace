import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { markAll } = await request.json().catch(() => ({}))
    
    if (markAll) {
      // Mark ALL orders as read (for initial setup - marks existing orders)
      await prisma.order.updateMany({
        data: {
          readBySuperAdmin: true,
        },
      })
    } else {
      // Mark only unread orders as read
      await prisma.order.updateMany({
        where: {
          readBySuperAdmin: false,
        },
        data: {
          readBySuperAdmin: true,
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error marking orders as read:', error)
    return NextResponse.json(
      { error: 'Failed to mark orders as read' },
      { status: 500 }
    )
  }
}

