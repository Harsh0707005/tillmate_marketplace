import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET PPN configuration
export async function GET() {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [environmentSetting, usernameSetting, passwordSetting] = await Promise.all([
      prisma.setting.findUnique({ where: { key: 'ppn_environment' } }),
      prisma.setting.findUnique({ where: { key: 'ppn_username' } }),
      prisma.setting.findUnique({ where: { key: 'ppn_password' } }),
    ])

    const environment = environmentSetting?.value || 'development'
    const username = usernameSetting?.value || ''
    // Don't return password in GET, only show if it's set
    const hasPassword = !!passwordSetting?.value

    return NextResponse.json({
      environment,
      username,
      hasPassword,
    })
  } catch (error) {
    console.error('Get PPN config error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch PPN configuration' },
      { status: 500 }
    )
  }
}

// PUT update PPN configuration
export async function PUT(request: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { environment, username, password } = body

    if (!environment || !['development', 'production'].includes(environment)) {
      return NextResponse.json(
        { error: 'Environment must be either "development" or "production"' },
        { status: 400 }
      )
    }

    if (!username) {
      return NextResponse.json(
        { error: 'Username is required' },
        { status: 400 }
      )
    }

    // Update or create settings
    await Promise.all([
      prisma.setting.upsert({
        where: { key: 'ppn_environment' },
        update: { value: environment },
        create: {
          key: 'ppn_environment',
          value: environment,
          description: 'PPN API environment (development or production)',
        },
      }),
      prisma.setting.upsert({
        where: { key: 'ppn_username' },
        update: { value: username },
        create: {
          key: 'ppn_username',
          value: username,
          description: 'PPN API username',
        },
      }),
    ])

    // Only update password if provided
    if (password) {
      await prisma.setting.upsert({
        where: { key: 'ppn_password' },
        update: { value: password },
        create: {
          key: 'ppn_password',
          value: password,
          description: 'PPN API password',
        },
      })
    }

    return NextResponse.json({
      success: true,
      message: 'PPN configuration updated successfully',
    })
  } catch (error) {
    console.error('Update PPN config error:', error)
    return NextResponse.json(
      { error: 'Failed to update PPN configuration' },
      { status: 500 }
    )
  }
}

