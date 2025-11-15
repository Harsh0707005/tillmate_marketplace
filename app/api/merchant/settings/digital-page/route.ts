import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    // Check if the setting exists
    const setting = await prisma.setting.findUnique({
      where: { key: 'digital_page_enabled' },
      select: { value: true }
    })

    // If setting doesn't exist, create it as enabled by default
    if (!setting) {
      await prisma.setting.create({
        data: {
          key: 'digital_page_enabled',
          value: 'true',
          description: 'Controls whether the digital page is enabled'
        }
      })
      return NextResponse.json({ enabled: true })
    }

    return NextResponse.json({ enabled: setting.value === 'true' })
  } catch (error) {
    console.error('Error getting digital page status:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
