import { NextResponse } from 'next/server'
import { getSuperAdminFromRequest } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [hostSetting, portSetting, userSetting, passwordSetting, fromSetting, fromNameSetting] = await Promise.all([
      prisma.setting.findUnique({ where: { key: 'smtp_host' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_port' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_user' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_password' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_from' } }),
      prisma.setting.findUnique({ where: { key: 'smtp_from_name' } }),
    ])

    return NextResponse.json({
      host: hostSetting?.value || '',
      port: portSetting?.value || '',
      user: userSetting?.value || '',
      hasPassword: !!passwordSetting?.value,
      from: fromSetting?.value || '',
      fromName: fromNameSetting?.value || '',
    })
  } catch (error) {
    console.error('Error fetching SMTP config:', error)
    return NextResponse.json({ error: 'Failed to fetch SMTP configuration' }, { status: 500 })
  }
}

export async function PUT(req: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest()
    if (!superAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { host, port, user, password, from, fromName } = await req.json()

    if (!host || !port || !user || !from || !fromName) {
      return NextResponse.json({ error: 'Host, port, user, from email, and from name are required' }, { status: 400 })
    }

    // Validate port is a number
    const portNum = parseInt(port)
    if (isNaN(portNum) || portNum < 1 || portNum > 65535) {
      return NextResponse.json({ error: 'Invalid port number (must be between 1 and 65535)' }, { status: 400 })
    }

    // Validate email format for from
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(from)) {
      return NextResponse.json({ error: 'Invalid email format for From Email' }, { status: 400 })
    }

    // Get existing password to check if we need to update it
    const existingPassword = await prisma.setting.findUnique({ where: { key: 'smtp_password' } })

    await prisma.$transaction([
      prisma.setting.upsert({
        where: { key: 'smtp_host' },
        update: { value: host },
        create: { key: 'smtp_host', value: host, description: 'SMTP Host' },
      }),
      prisma.setting.upsert({
        where: { key: 'smtp_port' },
        update: { value: port },
        create: { key: 'smtp_port', value: port, description: 'SMTP Port' },
      }),
      prisma.setting.upsert({
        where: { key: 'smtp_user' },
        update: { value: user },
        create: { key: 'smtp_user', value: user, description: 'SMTP Username' },
      }),
      ...(password || !existingPassword?.value
        ? [
            prisma.setting.upsert({
              where: { key: 'smtp_password' },
              update: { value: password },
              create: { key: 'smtp_password', value: password, description: 'SMTP App Password' },
            }),
          ]
        : []),
      prisma.setting.upsert({
        where: { key: 'smtp_from' },
        update: { value: from },
        create: { key: 'smtp_from', value: from, description: 'SMTP From Email' },
      }),
      prisma.setting.upsert({
        where: { key: 'smtp_from_name' },
        update: { value: fromName },
        create: { key: 'smtp_from_name', value: fromName, description: 'SMTP From Name' },
      }),
    ])

    return NextResponse.json({ message: 'SMTP configuration updated successfully' })
  } catch (error) {
    console.error('Error updating SMTP config:', error)
    return NextResponse.json({ error: 'Failed to update SMTP configuration' }, { status: 500 })
  }
}

