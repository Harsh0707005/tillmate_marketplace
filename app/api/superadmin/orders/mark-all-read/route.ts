import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST() {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Mark ALL orders as read (for initial setup - marks existing orders)
    await prisma.order.updateMany({
      data: {
        readBySuperAdmin: true,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error marking all orders as read:', error)
    return NextResponse.json(
      { error: 'Failed to mark all orders as read' },
      { status: 500 }
    )
  }
}

