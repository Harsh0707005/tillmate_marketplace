import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const admin = await prisma.superAdmin.findUnique({
      where: { id: superAdmin.superAdminId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
      },
    })

    if (!admin) {
      return NextResponse.json({ error: 'Super admin not found' }, { status: 404 })
    }

    return NextResponse.json({ superAdmin: admin })
  } catch (error) {
    console.error('Get super admin error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch super admin' },
      { status: 500 }
    )
  }
}

