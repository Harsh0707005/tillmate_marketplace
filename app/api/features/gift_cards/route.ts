import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // Check if the toggle exists, if not create it as enabled by default
    let toggle = await prisma.toggle.findUnique({
      where: { key: 'gift_cards' },
      select: { enabled: true }
    })

    // If toggle doesn't exist, create it as enabled by default
    if (!toggle) {
      await prisma.toggle.create({
        data: {
          key: 'gift_cards',
          label: 'Gift Cards',
          description: 'Enable/disable the gift cards feature',
          enabled: true
        }
      })
      toggle = { enabled: true }
    }

    return NextResponse.json({ enabled: toggle.enabled })
  } catch (error) {
    console.error('Error checking gift cards feature status:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
