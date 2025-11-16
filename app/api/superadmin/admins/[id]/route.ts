import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// DELETE super admin
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const adminId = parseInt(params.id)

    if (isNaN(adminId)) {
      return NextResponse.json(
        { error: 'Invalid admin ID' },
        { status: 400 }
      )
    }

    // Prevent deleting yourself
    if (adminId === superAdmin.superAdminId) {
      return NextResponse.json(
        { error: 'You cannot delete your own account' },
        { status: 400 }
      )
    }

    // Check if admin exists
    const admin = await prisma.superAdmin.findUnique({
      where: { id: adminId },
    })

    if (!admin) {
      return NextResponse.json(
        { error: 'Super admin not found' },
        { status: 404 }
      )
    }

    // Delete the admin
    await prisma.superAdmin.delete({
      where: { id: adminId },
    })

    return NextResponse.json({
      success: true,
      message: 'Super admin deleted successfully',
    })
  } catch (error: any) {
    console.error('Error deleting super admin:', error)
    if (error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Super admin not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to delete super admin' },
      { status: 500 }
    )
  }
}

