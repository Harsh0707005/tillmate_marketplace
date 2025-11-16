import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Count orders that haven't been read by super admin
    const unreadCount = await prisma.order.count({
      where: {
        readBySuperAdmin: false,
      },
    })

    return NextResponse.json({ unreadCount })
  } catch (error: any) {
    console.error('Error fetching unread orders count:', error)
    return NextResponse.json(
      { error: 'Failed to fetch unread orders count' },
      { status: 500 }
    )
  }
}
